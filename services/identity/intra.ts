import { syncOfferAccess } from "../offer-access";
import { AppError, type Viewer } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./session";
import { importClient } from "./admin";
import { fetchIntraProfile } from "@/sources/fortytwo";
import { getServerEnv } from "@/lib/env";
export async function completeIntraLink(viewer: Viewer, code: string, verifier: string) {
  const { user } = await requireIdentitySession(viewer);
  const env = getServerEnv();
  if (!env.FORTYTWO_CLIENT_ID || !env.FORTYTWO_CLIENT_SECRET || !env.APP_URL) throw new AppError("provider-unavailable", "42 linking is not configured.");
  await fetchIntraProfile({ code, verifier, clientId: env.FORTYTWO_CLIENT_ID,
    clientSecret: env.FORTYTWO_CLIENT_SECRET, redirectUri: new URL("/api/connect/42/callback", env.APP_URL).href }, async (profile, token) => {
    // Atomic identity reservation + project upsert. No access/refresh token enters Postgres.
    const { error } = await importClient().rpc("import_intra_projects", { owner_id: user.id,
      provider_id: profile.providerId, provider_login: profile.login, project_rows: profile.projects });
    if (error?.code === "23505") throw new AppError("forbidden", "This 42 account cannot be linked. Use the account already linked to this profile.");
    databaseFailure(error);
    // Project imports remain available if the optional offers scope is denied.
    await syncOfferAccess(viewer, token).catch(() => undefined);
  });
}
export async function disconnectIntra(viewer: Viewer) {
  const { user } = await requireIdentitySession(viewer);
  const { error } = await importClient().rpc("disconnect_intra", { owner_id: user.id });
  databaseFailure(error);
}
