import type { NextRequest } from "next/server";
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
    response.headers.set("Location", `${origin}/connections`);
    return response;
  } catch { return unavailable(); }
}
