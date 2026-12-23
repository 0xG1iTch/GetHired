import type { Viewer } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { offerAccess } from "@/sources/offer-access";
import { sourcePolicies } from "./jobs";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

// The verified OAuth callback has already reserved the identity. Only grant access to
// reviewed catalogue rows, never infer company, field, dates or engagement from text.
export async function syncOfferAccess(viewer: Viewer, token: string) {
  if (getServerEnv().FORTYTWO_OFFERS_ENABLED !== "true") return;
  const { user } = await requireIdentitySession(viewer);
  const source = (await sourcePolicies(viewer)).find(p => p.id === "intra-offers");
  if (!source) return;
  const ids = await offerAccess(token, source);
  if (!ids.length) return;
  const admin = importClient();
  const { data, error } = await admin.from("jobs").select("id").eq("source_id",source.id)
    .eq("is_fictional",false).in("external_id",ids);
  databaseFailure(error);
  if (!data?.length) return;
  const valid_until = new Date(Date.now() + 15 * 60_000).toISOString();
  databaseFailure((await admin.from("intra_offer_access").upsert(data.map(job => ({
    user_id:user.id, job_id:job.id, valid_until,
  })), { onConflict:"user_id,job_id" })).error);
}
