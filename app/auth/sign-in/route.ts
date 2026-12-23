import type { NextRequest } from "next/server";
import { appOrigin, authResponse, unavailable } from "../response";

export async function GET(request: NextRequest) {
  try {
    const origin = appOrigin();
    const { client, response } = authResponse(request);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true },
    });
    response.headers.set("Location", !error && data.url ? data.url : `${origin}/sign-in?error=1`);
    return response;
  } catch { return unavailable(); }
}
