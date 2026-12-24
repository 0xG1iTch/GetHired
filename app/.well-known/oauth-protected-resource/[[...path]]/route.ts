// Tells an assistant which server signs people in for the admin MCP (RFC 9728). Public facts only.
import { getServerEnv } from "@/lib/env";
import { appOrigin } from "../../../auth/response";

export const dynamic = "force-dynamic";
export function GET() {
  try {
    const { SUPABASE_URL } = getServerEnv();
    if (!SUPABASE_URL) throw new Error("not configured");
    return Response.json({ resource: `${appOrigin()}/mcp`, authorization_servers: [`${SUPABASE_URL.replace(/\/+$/, "")}/auth/v1`], bearer_methods_supported: ["header"], resource_name: "GetHired admin" },
      { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } });
  } catch { return Response.json({ error: "Sign-in is not configured." }, { status: 503 }); }
}
