// Owner: Aymane. Real offers behind the market pages, closed ones of the last month included, so a company's needs don't vanish with its last offer.
import type { Job, Viewer } from "@/lib/contracts";
import { OWN_SOURCE } from "@/lib/offers";
import { countMarket, type Count } from "@/lib/market";
import type { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { canReadJob, parseJobRow, sourcePolicies } from "./jobs";

/** Row rules hide what a source doesn't allow and anything not checked for a month. A student's private offers never count as the market. */
export async function recentOffers(viewer: Viewer, companyId?: string): Promise<Job[]> {
  const { client } = await requireIdentitySession(viewer);
  const query = client.from("jobs").select("*").eq("is_fictional", false).neq("source_id", OWN_SOURCE);
  const [{ data, error }, policies] = await Promise.all([companyId ? query.eq("company_id", companyId) : query, sourcePolicies(viewer)]);
  databaseFailure(error);
  const byId = new Map(policies.map((p) => [p.id, p]));
  return (data ?? []).map(parseJobRow).filter((job) => { const policy = byId.get(job.sourceId); return policy?.scope !== "42" && canReadJob({ ...job, expiresOn: null }, policy, false); }).toSorted((a, b) => b.postedOn.localeCompare(a.postedOn));
}

/** After each check of the job sites, today's counts replace the ones saved earlier today (UX-99). Offers of 42 and private ones never enter. */
export async function saveMarketDay(admin: ReturnType<typeof importClient>, today = new Date().toISOString().slice(0, 10)): Promise<number> {
  const [jobs, sources] = await Promise.all([admin.from("jobs").select("source_id,expires_on,title,field,engagement,city,required_skills,tasks,posted_on").eq("is_fictional", false).eq("hidden", false).neq("source_id", OWN_SOURCE).limit(1000), admin.from("sources").select("id").eq("scope", "morocco").eq("allow_display", true)]);
  databaseFailure(jobs.error); databaseFailure(sources.error);
  const open = new Set((sources.data ?? []).map((s) => s.id)), counts = countMarket((jobs.data ?? []).filter((j) => open.has(j.source_id) && (!j.expires_on || j.expires_on >= today)).map((j) => ({ title: j.title, field: j.field, engagement: j.engagement, city: j.city, requiredSkills: j.required_skills ?? [], tasks: j.tasks ?? [], postedOn: j.posted_on })));
  if (!counts.length) return 0;
  databaseFailure((await admin.from("market_days").delete().eq("day", today)).error);
  databaseFailure((await admin.from("market_days").insert(counts.map((c) => ({ day: today, ...c })))).error);
  return counts.length;
}
/** The saved day to compare with: the last one on or before `day`. `since` is the first day we ever saved. */
export async function marketOn(client: Awaited<ReturnType<typeof requireIdentitySession>>["client"], day: string): Promise<{ day: string | null; since: string | null; counts: Count[] }> {
  const [last, first] = await Promise.all([client.from("market_days").select("day").lte("day", day).order("day", { ascending: false }).limit(1).maybeSingle(), client.from("market_days").select("day").order("day").limit(1).maybeSingle()]);
  databaseFailure(last.error); databaseFailure(first.error);
  if (!last.data) return { day: null, since: first.data?.day ?? null, counts: [] };
  const { data, error } = await client.from("market_days").select("kind,what,offers").eq("day", last.data.day);
  databaseFailure(error);
  return { day: last.data.day, since: first.data!.day, counts: (data ?? []) as Count[] };
}
export const marketBefore = async (viewer: Viewer, day: string) => marketOn((await requireIdentitySession(viewer)).client, day);
