import { syncGithubProjects } from "@/services/projects";
import type { NextRequest } from "next/server";
import { CONSENT_COOKIE, CONSENT_ID } from "@/lib/consent";
import { appOrigin, authResponse, unavailable } from "../response";

export async function GET(request: NextRequest) {
  try {
    const origin = appOrigin();
    const { client, response } = authResponse(request);
    response.headers.set("Location", `${origin}/sign-in?error=1`);
    const code = request.nextUrl.searchParams.get("code");
    if (!code || request.nextUrl.searchParams.has("error")) return response;

    // Supabase validates the PKCE verifier stored by /auth/sign-in.
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session) return response;
    // ARCH-12: persist only the app session, not GitHub's provider tokens.
    const { data: clean, error: sessionError } = await client.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (sessionError || !clean.user) {
      await client.auth.signOut({ scope: "local" });
      return response;
    }
    const { error: profileError } = await client.from("profiles").upsert(
      { user_id: clean.user.id }, { onConflict: "user_id", ignoreDuplicates: true },
    );
    if (profileError) {
      await client.auth.signOut({ scope: "local" });
      return response;
    }
    // A4: the GitHub token is used in this callback only. Import errors never block sign-in.
    let destination = "/connections";
    if (clean.user.identities?.some(i => i.provider === "github")) {
      try {
        const count = await syncGithubProjects(clean.user, data.session.provider_token ?? undefined);
        destination += "?github=" + count;
      } catch {
        destination += "?github=retry";
      }
    }
    // Keep onboarding and failed imports actionable. A saved path resumes the workspace.
    if (!destination.endsWith("=retry")) {
      const { data: profile } = await client.from("profiles").select("active_path_id,mission_draft")
        .eq("user_id", clean.user.id).maybeSingle();
      if (profile?.active_path_id || profile?.mission_draft) destination = "/agent";
    }
    // An assistant asked to connect before this sign-in: go back to that question. The path is fixed and the code is checked again there.
    const asked = request.cookies.get(CONSENT_COOKIE)?.value;
    if (asked && CONSENT_ID.test(asked)) { destination = `/oauth/consent?authorization_id=${asked}`; response.cookies.set(CONSENT_COOKIE, "", { path: "/", maxAge: 0 }); }
    response.headers.set("Location", origin + destination);
    return response;
  } catch { return unavailable(); }
}
