// A5: server-reviewed source policies cannot be supplied/overridden by the upload.
import { z } from "zod";
import { identity } from "@/services/identity";
import { importJobCatalogue } from "@/services/jobs";
import { AppError } from "@/lib/contracts";
import { appOrigin } from "@/app/auth/response";
export async function POST(request: Request) {
  if (request.headers.get("origin") !== appOrigin()) return Response.json({ error: "Forbidden" }, { status: 403 });
  const viewer = await identity.getViewer();
  if (!viewer) return Response.json({ error: "Sign in first" }, { status: 401 });
  const text = await request.text();
  if (text.length > 1_000_000) return Response.json({ error: "Catalogue too large" }, { status: 413 });
  try {
    const input = z.object({ jobs: z.array(z.unknown()).max(500) }).strict().parse(JSON.parse(text));
    return Response.json(await importJobCatalogue(viewer, input.jobs), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof AppError ? e.message : "Invalid catalogue" },
      { status: e instanceof AppError && e.code === "forbidden" ? 403 : e instanceof AppError && e.code === "provider-unavailable" ? 503 : 400 });
  }
}
