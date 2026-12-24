import type { Viewer } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { canStoreJob } from "@/sources/policy";
import { readIntraOffers, permitsIntra } from "@/sources/offer-access";
import { jobRow, sourcePolicies } from "./jobs";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

// The verified OAuth callback has already reserved the identity. Only grant access to
// reviewed catalogue rows or offers from explicitly mapped employers.
export async function syncOfferAccess(viewer: Viewer, token: string) {
  if (getServerEnv().FORTYTWO_OFFERS_ENABLED !== "true") return;
  const { user } = await requireIdentitySession(viewer);
  const source = (await sourcePolicies(viewer)).find(p => p.id === "intra-offers");
  if (!source || !permitsIntra(source)) return;
  const admin = importClient();
  const links = await admin.from("intra_employers").select("provider_id,company_id");
  databaseFailure(links.error);
  const companies = new Map<number,string>((links.data ?? []).map(r => [Number(r.provider_id),r.company_id]));
  const {ids,jobs} = await readIntraOffers(token, source, companies);
  // A refresh replaces the previous grant, including when the student lost access.
  databaseFailure((await admin.from("intra_offer_access").delete().eq("user_id",user.id)).error);
  if (!ids.length) return;
  const policies = new Map([[source.id,source]]);
  const rows = jobs.filter(j => canStoreJob(j, policies).ok).map(jobRow);
  // Preserve reviewed catalogue records and hidden status on subsequent checks.
  if (rows.length) databaseFailure((await admin.from("jobs").upsert(rows, {
    onConflict:"source_id,external_id", ignoreDuplicates:true,
  })).error);
  const { data, error } = await admin.from("jobs").select("id").eq("source_id",source.id)
    .eq("is_fictional",false).in("external_id",ids);
  databaseFailure(error);
  if (!data?.length) return;
  const valid_until = new Date(Date.now() + 15 * 60_000).toISOString();
  databaseFailure((await admin.from("intra_offer_access").upsert(data.map(job => ({
    user_id:user.id, job_id:job.id, valid_until,
  })), { onConflict:"user_id,job_id" })).error);
}
