// A5: read catalogue and policies with the user's RLS session; permission decisions stay server-side.
import { z } from "zod";
import { AppError, Job, SourcePolicy, type Viewer } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { canStoreJob, isExpired, isMoroccoEligible } from "@/sources/policy";
import { importClient } from "./identity/admin";
import { emailRoute } from "@/lib/apply";
import { permitsIntra } from "@/sources/offer-access";
import { getServerEnv } from "@/lib/env";
import { OWN_SOURCE } from "@/lib/offers";
const SourceRow = z.object({ id: z.string(), name: z.string(), scope: z.string(),
  allow_retrieve: z.boolean(), allow_display: z.boolean(), allow_store: z.boolean(), allow_rank: z.boolean(), allow_send_to_model: z.boolean(),
  permission_ref: z.string(), attribution: z.string(), reviewed_on: z.string(), retention_days: z.number().nullable(), is_fictional: z.boolean(),
}).transform(s => SourcePolicy.parse({ id: s.id, name: s.name, scope: s.scope,
  allow: { retrieve: s.allow_retrieve, display: s.allow_display, store: s.allow_store, rank: s.allow_rank, sendToModel: s.allow_send_to_model },
  permissionRef: s.permission_ref, attribution: s.attribution, reviewedOn: s.reviewed_on, retentionDays: s.retention_days, isFictional: s.is_fictional,
}));
export const columnMap = { sourceId: "source_id", companyId: "company_id", requiredSkills: "required_skills", preferredSkills: "preferred_skills",
  educationText: "education_text", monthlyMad: "monthly_mad", minYears: "min_years", startsOn: "starts_on", postedOn: "posted_on", expiresOn: "expires_on",
  lastCheckedAt: "last_checked_at", applyUrl: "apply_url", isFictional: "is_fictional" };
export function parseJobRow(row: Record<string, unknown>): Job {
  const mapped = { ...row };
  for (const [key, column] of Object.entries(columnMap)) mapped[key] = row[column];
  // PostgREST emits timestamptz with +00:00. The shared contract requires UTC Z.
  mapped.lastCheckedAt = new Date(z.iso.datetime({ offset: true }).parse(mapped.lastCheckedAt)).toISOString();
  return Job.parse(mapped);
}
export const parsePolicies = (rows: unknown[]): SourcePolicy[] => z.array(SourceRow).parse(rows);
export async function sourcePolicies(viewer: Viewer): Promise<SourcePolicy[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("sources").select("*");
  databaseFailure(error);
  return parsePolicies(data ?? []);
}
export function canReadJob(job: Job, policy: SourcePolicy | undefined, has42: boolean, today = new Date().toISOString().slice(0, 10)) {
  if (!["https:", "http:"].includes(new URL(job.applyUrl).protocol) && !emailRoute(job.applyUrl)) return false;
  if (!policy?.allow.display || !policy.allow.rank || !policy.allow.store || !policy.allow.retrieve || isExpired(job, today)) return false;
  if (policy.scope === "42" && !has42) return false;
  if (policy.scope === "morocco" && !isMoroccoEligible(job).ok) return false;
  if (policy.retentionDays !== null && Date.parse(`${today}T00:00:00Z`) - Date.parse(job.lastCheckedAt) > policy.retentionDays * 86_400_000) return false;
  return true;
}
export function intraStatus(policies: SourcePolicy[]) {
  if (getServerEnv().FORTYTWO_OFFERS_ENABLED !== "true") return "off";
  return policies.some(permitsIntra) ? "ready" : "policy";
}
export function intraEnabled(policies: SourcePolicy[]) {
  return intraStatus(policies) === "ready";
}
export async function listJobs(viewer: Viewer, scope?: "42" | "morocco") {
  const { client, user } = await requireIdentitySession(viewer);
  const [policies, rows, intra] = await Promise.all([
    sourcePolicies(viewer), client.from("jobs").select("*"),
    client.from("provider_identities").select("id").eq("user_id", user.id).eq("provider", "42").eq("status", "connected").maybeSingle(),
  ]);
  databaseFailure(rows.error); databaseFailure(intra.error);
  const byId = new Map(policies.map(s => [s.id, s]));
  const enabled = intraEnabled(policies);
  return (rows.data ?? []).map(parseJobRow).filter(job => {
    const policy = byId.get(job.sourceId);
    if (policy?.scope === "42" && (!enabled || !permitsIntra(policy))) return false;
    return (!scope || policy?.scope === scope) && canReadJob(job, policy, !!intra.data);
  });
}
/** Every real offer the student may see, whatever their preferences, newest first (SRC-34). */
export async function liveOffers(viewer: Viewer): Promise<Job[]> {
  return (await listJobs(viewer, "morocco")).filter(job => !job.isFictional && job.sourceId !== OWN_SOURCE).toSorted((a, b) => b.postedOn.localeCompare(a.postedOn));
}
// Import callers must be verified reviewers; catalogue input cannot grant its own permissions.
export async function importJobCatalogue(viewer: Viewer, rawJobs: unknown[]) {
  const { client, user } = await requireIdentitySession(viewer);
  const reviewer = await client.from("reviewers").select("user_id").eq("user_id", user.id).maybeSingle();
  databaseFailure(reviewer.error);
  if (!reviewer.data) throw new AppError("forbidden", "Catalogue import requires a reviewer.");
  if (rawJobs.length > 500) throw new AppError("invalid", "Import at most 500 jobs at a time.");
  const policies = new Map((await sourcePolicies(viewer)).map(s => [s.id, s]));
  const accepted: Job[] = []; const rejected: { jobId: string | null; reason: string }[] = [];
  for (const raw of rawJobs) {
    const decision = canStoreJob(raw, policies);
    if (!decision.ok) rejected.push({ jobId: decision.jobId, reason: decision.reason });
    else if (decision.policy.scope === "42" && (!permitsIntra(decision.policy) || !/^[1-9]\d*$/.test(decision.job.id)))
      rejected.push({ jobId: decision.job.id, reason: "A reviewed Intra policy and numeric 42 offer ID are required." });
    else accepted.push(decision.job);
  }
  const unique = [...new Map(accepted.map(job => [`${job.sourceId}:${job.id}`, job])).values()];
  if (unique.length) {
    const rows = unique.map(jobRow);
    const { error } = await importClient().from("jobs").upsert(rows, { onConflict: "source_id,external_id" });
    databaseFailure(error);
  }
  return { imported: unique.length, rejected };
}

export function jobRow(job: Job) {
  const row: Record<string, unknown> = { ...job, external_id: job.id };
  delete row.id;
  for (const [key, column] of Object.entries(columnMap)) { row[column] = row[key]; delete row[key]; }
  return row;
}
