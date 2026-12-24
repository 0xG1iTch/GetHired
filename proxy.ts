// Mohamed — A1: refresh cookies before Server Components render.
// Authorization stays in getViewer/services, not just this proxy (ARCH-19/20).
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { createSessionClient } from "@/services/identity/client";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  response.headers.set("Cache-Control", "private, no-store");
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return response;
  const client = createSessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (values, headers) => {
      values.forEach(({ name, value }) => request.cookies.set(name, value));
      const previous = response.cookies.getAll();
      response = NextResponse.next({ request });
      previous.forEach((cookie) => response.cookies.set(cookie));
      values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      response.headers.set("Cache-Control", "private, no-store");
    },
  });
  const claims = await client.auth.getClaims();
  const operation = request.headers.get("x-gethired-operation");
  if (operation && request.method === "POST" && (request.headers.has("next-action") || request.nextUrl.pathname === "/api/chat")) {
    const subject = claims.data?.claims.sub;
    if (!subject || subject !== request.headers.get("x-gethired-owner")) return new NextResponse(null,{status:401});
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(operation)) return new NextResponse(null,{status:400});
    const claim = await client.rpc("claim_delivery", { channel_name:"request", operation_id:operation });
    if (claim.error) return new NextResponse(null,{status:503,headers:{"x-delivery":"not-started"}});
    if (!claim.data) return new NextResponse(null,{status:409,headers:{"x-delivery":"already-started"}});
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health|auth/|mcp$|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
