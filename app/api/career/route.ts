import { identity } from "@/services/identity";
import { readCareer } from "@/services/career";
import { changeCareer } from "@/services/career-actions";
import { AppError } from "@/lib/contracts";
import { appOrigin } from "@/app/auth/response";

function reply(data: unknown, status = 200) {
  return Response.json(data,{ status, headers: { "Cache-Control":"private, no-store" } });
}
async function handle(request?: Request) {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return reply({ error:"unauthenticated" },401);
    if (!request) return reply(await readCareer(viewer));
    if (request.headers.get("origin") !== appOrigin()) return reply({ error:"forbidden" },403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({ error:"invalid" },415);
    const text = await request.text();
    if (text.length > 8192) return reply({ error:"invalid" },413);
    await changeCareer(viewer,JSON.parse(text));
    return reply({ saved:true });
  } catch (e) {
    if (e instanceof SyntaxError) return reply({ error:"invalid" },400);
    if (e instanceof AppError && e.code !== "provider-unavailable")
      return reply({ error:e.code },e.code === "invalid" ? 400 : e.code === "not-found" ? 404 : e.code === "unauthenticated" ? 401 : 403);
    return reply({ error:"unavailable" },503);
  }
}
export function GET() { return handle(); }
export function POST(request: Request) { return handle(request); }
