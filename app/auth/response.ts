// A1: fixed configured redirects; no user-controlled return URL or forwarded host.
import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { createSessionClient } from "@/services/identity/client";

export function appOrigin() {
  const url = getServerEnv().APP_URL;
  if (!url) throw new AppError("provider-unavailable", "Set APP_URL to enable sign-in.");
  return new URL(url).origin;
}

export function authResponse(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  response.headers.set("Cache-Control", "private, no-store");
  const client = createSessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (values, headers) => {
      values.forEach(({ name, value, options }) => {
        request.cookies.set(name, value);
        response.cookies.set(name, value, options);
      });
      Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
    },
  });
  return { client, response };
}

export function unavailable() {
  return NextResponse.json({ error: "Sign-in is unavailable. Check the server configuration." }, {
    status: 503, headers: { "Cache-Control": "no-store" },
  });
}
