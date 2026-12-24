import type { Viewer } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { withIntraAccount } from "@/sources/fortytwo";
import { IntraDenied, liveOffers } from "@/sources/intra-live";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { z } from "zod";

export async function readStudentOffers(viewer: Viewer, code: string, verifier: string) {
  const env = getServerEnv();
  if (!viewer.has42 || env.FORTYTWO_OFFERS_ENABLED !== "true" ||
      !env.FORTYTWO_CLIENT_ID || !env.FORTYTWO_CLIENT_SECRET || !env.APP_URL) throw new IntraDenied();
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("provider_identities").select("provider_user_id")
    .eq("user_id", user.id).eq("provider", "42").eq("status", "connected").maybeSingle();
  databaseFailure(error);
  if (!data) throw new IntraDenied();
  return withIntraAccount({ code, verifier, clientId: env.FORTYTWO_CLIENT_ID,
    clientSecret: env.FORTYTWO_CLIENT_SECRET, redirectUri: new URL("/api/connect/42/callback", env.APP_URL).href },
    async (account, token) => {
      const { id } = z.object({ id: z.number().int().positive() }).parse(account);
      if (String(id) !== data.provider_user_id) throw new IntraDenied();
      return liveOffers(token);
    });
}
