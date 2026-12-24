import { z } from "zod";
import { Decision, Goal } from "./career";

export const lifetime = 24 * 60 * 60 * 1000;
export const PendingSave = z.object({
  id: z.uuid(), owner: z.uuid(), created: z.number().int().nonnegative(),
  change: z.discriminatedUnion("action", [
    z.object({ action:z.literal("track"), decision:Decision.refine(d => !["seen","dismissed"].includes(d.stage)) }).strict(),
    z.object({ action:z.literal("goal"), goal:Goal.nullable() }).strict(),
  ]),
}).strict();
export type PendingSave = z.infer<typeof PendingSave>;
export function pendingSave(owner:string, form:FormData):PendingSave {
  const jobId = form.get("jobId"), skill = form.get("skill");
  return PendingSave.parse({ id:crypto.randomUUID(), owner, created:Date.now(), change:jobId ?
    { action:"track", decision:{jobId,stage:form.get("stage"),followUp:form.get("followUp") || null} } :
    { action:"goal", goal:skill ? {skill,targetDay:form.get("targetDay") || null} : null } });
}
