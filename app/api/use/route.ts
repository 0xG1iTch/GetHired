// UX-95: one use of the app, counted without who. Always the same answer: nothing on the page waits for it.
import { identity } from "@/services/identity";
import { recordUse } from "@/services/usage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await identity.getViewer();
  if (viewer) {
    const text = await request.text();
    let use: unknown = null;
    if (text.length < 1000) try { use = JSON.parse(text); } catch {}
    await recordUse(viewer, use).catch(() => console.error("a use wasn't counted"));
  }
  return new Response(null, { status: viewer ? 204 : 401, headers: { "Cache-Control": "no-store" } });
}
