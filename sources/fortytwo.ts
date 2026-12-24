// A3: pure fetch/normalize adapter. Tokens exist only during this request.
import { z } from "zod";
import { AppError } from "@/lib/contracts";
// A3: 21 identifies the 42cursus. A finished Piscine exercise can also be validated.
const CURSUS_ID = 21;
export const IntraProfile = z.object({ id: z.number().int().positive(), login: z.string().min(1),
  projects_users: z.array(z.object({ status: z.string(), "validated?": z.boolean().nullable(),
    cursus_ids: z.array(z.number().int()).nullish(),
    project: z.object({ id: z.number().int().positive(), name: z.string().min(1), slug: z.string().min(1) }),
  })).max(2000),
});
export function normalizeIntraProfile(raw: unknown) {
  return normalizeProjects(IntraProfile.parse(raw));
}
function normalizeProjects(data: z.infer<typeof IntraProfile>) {
  const passed = data.projects_users.filter(p => p.status === "finished" && p["validated?"] === true);
  const cursus = passed.filter(p => p.cursus_ids?.includes(CURSUS_ID) &&
    !/piscine/i.test(p.project.slug + " " + p.project.name));
  return { providerId: String(data.id), login: data.login,
    projects: [...new Map(cursus
      .map(p => [p.project.id, { externalId: String(p.project.id), name: p.project.name,
        url: `https://projects.intra.42.fr/projects/${encodeURIComponent(p.project.slug)}` }])).values()],
  };
}
type OAuthInput = { code: string; verifier: string; clientId: string; clientSecret: string; redirectUri: string };
export async function withIntraAccount<T>(input: OAuthInput, read: (account: unknown, token: string) => Promise<T>) {
  const response = await fetch("https://api.intra.42.fr/oauth/token", { method: "POST", cache: "no-store", redirect: "error",
    signal: AbortSignal.timeout(10_000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", client_id: input.clientId,
      client_secret: input.clientSecret, code: input.code, redirect_uri: input.redirectUri, code_verifier: input.verifier }),
  });
  if (!response.ok) throw new AppError("provider-unavailable", "42 did not authorize the import. Reconnect to retry.");
  const token = z.object({ access_token: z.string().min(1) }).parse(await response.json());
  const profile = await fetch("https://api.intra.42.fr/v2/me", { cache: "no-store", redirect: "error",
    signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${token.access_token}` } });
  if (!profile.ok) throw new AppError("provider-unavailable", "42 projects could not be loaded. Reconnect to retry.");
  return read(await profile.json(), token.access_token);
}
export async function fetchIntraProfile(input: OAuthInput, onVerified?: (profile: ReturnType<typeof normalizeIntraProfile>, token: string) => Promise<void>) {
  return withIntraAccount(input, async (account, token) => {
    const raw = IntraProfile.parse(account);
    // Avoid replacing a good snapshot if the provider stops returning cursus metadata.
    const passed = raw.projects_users.filter(p => p.status === "finished" && p["validated?"] === true);
    if (passed.length && !passed.some(p => p.cursus_ids?.length)) {
      throw new AppError("provider-unavailable", "42 did not return course memberships. Try reconnecting later.");
    }
    const normalized = normalizeProjects(raw);
    await onVerified?.(normalized, token);
    return normalized;
  });
}
