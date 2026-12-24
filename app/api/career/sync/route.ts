import { revalidatePath } from "next/cache";
import { appOrigin } from "@/app/auth/response";
import { PendingSave, lifetime } from "@/lib/delivery";
import { identity } from "@/services/identity";
import { changeCareer } from "@/services/career-actions";
import { offersToTell } from "@/services/application-story";
import { AppError } from "@/lib/contracts";

export async function POST(request: Request) {
  const reply = (status:number, body = {}) => Response.json(body,{ status, headers:{"Cache-Control":"private, no-store"} });
  if (request.headers.get("origin") !== appOrigin()) return reply(403);
  const viewer = await identity.getViewer();
  if (!viewer) return reply(401);
  const item = PendingSave.safeParse(await request.json().catch(() => null)).data;
  if (!item || Date.now()-item.created > lifetime || item.created > Date.now()+300000) return reply(400);
  if (item.owner !== viewer.userId) return reply(403);
  try {
    await changeCareer(viewer,item.change,item.id);
  } catch(error) {
    if (error instanceof AppError && ["invalid","not-found","forbidden"].includes(error.code)) return reply(422);
    return reply(503);
  }
  for (const path of ["/agent","/applications","/roadmap","/opportunities"]) revalidatePath(path,"layout");
  const jobId = item.change.action === "track" && item.change.decision.jobId;
  const tell = jobId && await offersToTell(viewer).then(rows => rows.some(row => row.jobId === jobId), () => false);
  return reply(200,{saved:true,tell});
}
