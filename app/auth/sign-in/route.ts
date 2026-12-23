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
    const destination = new URL(!error && data.url ? data.url : `${origin}/sign-in?error=1`);
    // Docker's host alias is unreachable from a browser on the host machine.
    if (destination.hostname === "host.docker.internal" && new URL(origin).hostname === "localhost") {
      destination.hostname = "127.0.0.1";
    }
    response.headers.set("Location", destination.href);
    return response;
  } catch { return unavailable(); }
}
