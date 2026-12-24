import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { identity } from "@/services/identity";
import { completeIntraLink } from "@/services/identity/intra";
import { verifyOAuthState } from "@/lib/oauth";
import { appOrigin } from "@/app/auth/response";
const Transaction = z.object({ live: z.boolean().optional(), offers: z.boolean().optional(), settings: z.boolean().optional(), state: z.string().min(40), verifier: z.string().min(43), userId: z.uuid(), issuedAt: z.number() });
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/connections?intra=failed", appOrigin()));
  response.headers.set("Cache-Control", "private, no-store");
  response.cookies.set("gethired-intra", "", { path: "/api/connect/42", maxAge: 0 });
  try {
    const viewer = await identity.getViewer();
    const transaction = Transaction.parse(JSON.parse(request.cookies.get("gethired-intra")?.value ?? "null"));
    const destination = transaction.offers ? "/opportunities?scope=42&" : transaction.settings ? "/settings/connections?" : "/connections?";
    response.headers.set("Location", `${appOrigin()}${destination}intra=failed`);
    const code = request.nextUrl.searchParams.get("code");
    if (!viewer || transaction.userId !== viewer.userId || !code || code.length > 2048 || request.nextUrl.searchParams.has("error") ||
      Date.now() - transaction.issuedAt > 600_000 || transaction.issuedAt > Date.now() ||
      !verifyOAuthState(transaction.state, request.nextUrl.searchParams.get("state"))) return response;
    if (transaction.live && viewer.has42) {
      // Redeem the one-use code in a same-origin POST so offers never enter the router cache.
      response.cookies.set("intra-read", JSON.stringify({ code, verifier: transaction.verifier,
        userId: viewer.userId, issuedAt: Date.now() }), {
        path: "/api/connect/42/live", httpOnly: true, sameSite: "strict",
        secure: appOrigin().startsWith("https:"), maxAge: 90,
      });
      response.headers.set("Location", appOrigin() + "/opportunities?scope=42&intra=read");
      return response;
    }
    await completeIntraLink(viewer, code, transaction.verifier);
    response.headers.set("Location", `${appOrigin()}${destination}intra=connected`);
  } catch { /* Fixed public error: never serialize tokens, provider bodies or account IDs. */ }
  return response;
}
