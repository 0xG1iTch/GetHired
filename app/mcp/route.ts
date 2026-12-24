// The admin MCP (docs/admin-mcp.md): GetHired from Claude, ChatGPT or any assistant, for reviewers only.
// The person signs in with GitHub on our own page. Supabase gives the assistant a short token, and every call checks it again.
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { Viewer } from "@/lib/contracts";
import { adminServer } from "@/services/admin-tools";
import { identity } from "@/services/identity";
import { sessionOf } from "@/services/identity/client";
import { actAs } from "@/services/identity/held";
import { appOrigin } from "../auth/response";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const handler = createMcpHandler(({ authInfo }) => adminServer(authInfo!.extra!.viewer as Viewer), { legacy: "stateless", onerror: (error) => console.error("MCP", error.name) });
const refuse = (status: number, message: string, headers: Record<string, string> = {}) => Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });

async function serve(request: Request): Promise<Response> {
  try {
    const token = /^Bearer ([\w.~+/-]{20,8000}=*)$/i.exec(request.headers.get("authorization") ?? "")?.[1], session = token ? await sessionOf(token) : null;
    // This answer is how an assistant learns where to sign in (RFC 9728).
    if (!session) return refuse(401, "Sign in to GetHired first.", { "WWW-Authenticate": `Bearer resource_metadata="${appOrigin()}/.well-known/oauth-protected-resource/mcp"` });
    return await actAs(session, async () => {
      const viewer = await identity.getViewer();
      if (!viewer?.isReviewer) return refuse(403, "Only GetHired reviewers can use this.");
      return handler.fetch(request, { authInfo: { token: "", clientId: "gethired-admin", scopes: [], extra: { viewer } } });
    });
  } catch (error) {
    console.error("MCP", error instanceof Error ? error.name : "unknown");
    return refuse(503, "GetHired can't answer right now. Try again.");
  }
}
export { serve as GET, serve as POST, serve as DELETE };
