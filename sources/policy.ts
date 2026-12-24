// Deny-by-default source policy and Morocco geography gate (SRC-01 to SRC-12, SRC-37).
// Pure module: never writes to the database and never imports app/, agent/, or components/.
import { Job, SourcePolicy } from "@/lib/contracts";
import { emailRoute, isSharedMailbox } from "@/lib/apply";
import { knownSkills } from "@/lib/skills";

export type PolicyRejectReason =
  | "invalid-job"
  | "missing-policy"
  | "store-not-allowed"
  | "retrieve-not-allowed"
  | "unknown-country"
  | "non-moroccan"
  | "remote-not-morocco-only"
  | "expired";

export type PolicyDecision =
  | { ok: true; job: Job; policy: SourcePolicy }
  | { ok: false; reason: PolicyRejectReason; jobId: string | null };

function isoDate(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function isExpired(job: Job, today: string = isoDate(new Date())): boolean {
  return job.expiresOn !== null && job.expiresOn < today;
}

export function isMoroccoEligible(job: Job): { ok: true } | { ok: false; reason: PolicyRejectReason } {
  if (job.country === null) {
    return { ok: false, reason: "unknown-country" };
  }
  if (job.country.toUpperCase() !== "MA") {
    return { ok: false, reason: "non-moroccan" };
  }
  if (job.remote === "wider" || job.remote === "unknown") {
    return { ok: false, reason: "remote-not-morocco-only" };
  }
  return { ok: true };
}

export function canSendToModel(policy: SourcePolicy | undefined): boolean {
  return Boolean(policy && policy.allow.sendToModel);
}

export function canStoreJob(
  rawJob: unknown,
  policies: ReadonlyMap<string, SourcePolicy>,
  opts?: { today?: string },
): PolicyDecision {
  const parsed = Job.safeParse(rawJob);
  if (!parsed.success) {
    const rawId =
      rawJob && typeof rawJob === "object" && "id" in rawJob && typeof rawJob.id === "string"
        ? rawJob.id
        : null;
    return { ok: false, reason: "invalid-job", jobId: rawId };
  }

  const job = parsed.data;
  if ([...job.requiredSkills, ...job.preferredSkills, ...job.tasks].some(skill => !knownSkills.has(skill))) return { ok: false, reason: "invalid-job", jobId: job.id };
  const email = emailRoute(job.applyUrl); // an imported offer may name a shared mailbox, never a person's address
  if (email ? !isSharedMailbox(email.address) : !["https:", "http:"].includes(new URL(job.applyUrl).protocol)) return { ok: false, reason: "invalid-job", jobId: job.id };
  const policy = policies.get(job.sourceId);
  if (!policy) {
    return { ok: false, reason: "missing-policy", jobId: job.id };
  }
  if (job.isFictional !== policy.isFictional) return { ok: false, reason: "invalid-job", jobId: job.id };
  if (!policy.allow.retrieve) {
    return { ok: false, reason: "retrieve-not-allowed", jobId: job.id };
  }
  if (!policy.allow.store) {
    return { ok: false, reason: "store-not-allowed", jobId: job.id };
  }

  if (policy.scope === "morocco") {
    const geo = isMoroccoEligible(job);
    if (!geo.ok) {
      return { ok: false, reason: geo.reason, jobId: job.id };
    }
  }

  const today = opts?.today ?? isoDate(new Date());
  if (isExpired(job, today)) {
    return { ok: false, reason: "expired", jobId: job.id };
  }

  return { ok: true, job, policy };
}
