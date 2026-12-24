import { NextRequest, NextResponse } from "next/server";
import { identity } from "@/services/identity";
import { getServerEnv } from "@/lib/env";
import { createOAuthState, createPkcePair } from "@/lib/oauth";
import { appOrigin } from "@/app/auth/response";
export async function GET(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return new NextResponse(null, { status: 403 });
  const viewer = await identity.getViewer();
  if (!viewer) return NextResponse.redirect(new URL("/sign-in", appOrigin()));
  const env = getServerEnv();
  const live = request.nextUrl.searchParams.get("from") === "live42";
  const offers = live || request.nextUrl.searchParams.get("from") === "offers";
  if (live && (!viewer.has42 || env.FORTYTWO_OFFERS_ENABLED !== "true"))
    return NextResponse.redirect(new URL("/opportunities?scope=42&intra=unavailable", appOrigin()));
  const settings = request.nextUrl.searchParams.get("from") === "settings";
  if (!env.FORTYTWO_CLIENT_ID || !env.FORTYTWO_CLIENT_SECRET) return NextResponse.redirect(new URL(offers ? "/opportunities?scope=42&intra=unavailable" : settings ? "/settings/connections?intra=unavailable" : "/connections?intra=unavailable", appOrigin()));
  const state = createOAuthState(); const pkce = createPkcePair();
  const url = new URL("https://api.intra.42.fr/oauth/authorize");
  url.search = new URLSearchParams({ client_id: env.FORTYTWO_CLIENT_ID, response_type: "code", scope: "public",
    redirect_uri: `${appOrigin()}/api/connect/42/callback`, state, code_challenge: pkce.challenge, code_challenge_method: pkce.method }).toString();
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store");
  response.cookies.set("gethired-intra", JSON.stringify({ live, offers, settings, state, verifier: pkce.verifier, userId: viewer.userId, issuedAt: Date.now() }),
    { httpOnly: true, secure: appOrigin().startsWith("https:"), sameSite: "lax", path: "/api/connect/42", maxAge: 600 });
  return response;
}
