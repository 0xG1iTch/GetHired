// Someone wants to connect an assistant and isn't signed in yet: remember the question, then sign in. The way back is fixed (app/auth/callback).
import { NextResponse, type NextRequest } from "next/server";
import { CONSENT_COOKIE, CONSENT_ID } from "@/lib/consent";
import { appOrigin, unavailable } from "../../auth/response";

export function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("authorization_id") ?? "", origin = appOrigin(), response = NextResponse.redirect(`${origin}/sign-in`, 303);
    if (CONSENT_ID.test(id)) response.cookies.set(CONSENT_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https://"), path: "/", maxAge: 600 });
    return response;
  } catch { return unavailable(); }
}
