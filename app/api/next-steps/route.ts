// The chat panel's opening: the student's own next steps. Private, never cached.
import { identity } from "@/services/identity";
import { standing } from "@/services/next-steps";

export const dynamic = "force-dynamic";

export async function GET() {
  const viewer = await identity.getViewer();
  if (!viewer) return Response.json({ steps: [] }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const { steps } = await standing(viewer);
  return Response.json({ steps }, { headers: { "Cache-Control": "private, no-store" } });
}
