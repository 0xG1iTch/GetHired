// Owner: Aymane. Real offers behind the market pages, closed ones of the last month included, so a company's needs don't vanish with its last offer.
import type { Job, Viewer } from "@/lib/contracts";
import { OWN_SOURCE } from "@/lib/offers";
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
