"use server";
import { redirect } from "next/navigation";
import { CONSENT_ID } from "@/lib/consent";
import { identity } from "@/services/identity";
import { getSessionClient } from "@/services/identity/client";

/** Allow or refuse one assistant. Only a reviewer can allow, whatever the page showed. */
export async function decideConsentAction(form: FormData) {
  const id = String(form.get("authorization_id")), allow = form.get("decision") === "allow";
  if (!CONSENT_ID.test(id)) redirect("/oauth/consent");
  const viewer = await identity.getViewer();
  if (!viewer) redirect(`/oauth/start?authorization_id=${id}`);
  const { oauth } = (await getSessionClient()).auth;
  const { data } = allow && viewer.isReviewer ? await oauth.approveAuthorization(id, { skipBrowserRedirect: true }) : await oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  redirect(data?.redirect_url ?? "/oauth/consent?failed=1");
}
