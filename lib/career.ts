import { z } from "zod";
import { Slug } from "./contracts";
import { skillLabel } from "./skills";

export const Goal = z.object({ skill: Slug.max(64), targetDay: z.iso.date().nullable() }).strict();
export type Goal = z.infer<typeof Goal>;
export const Stage = z.enum(["seen","dismissed","saved","applied","interview","offer","accepted","rejected","withdrawn"]);
export const Decision = z.object({
  jobId: z.uuid(), stage: Stage, followUp: z.iso.date().nullable(),
}).strict().refine(d => !d.followUp || ["saved","applied","interview","offer"].includes(d.stage));
export type Decision = z.infer<typeof Decision>;
export const CareerChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), experienceId:z.uuid(), enabled:z.boolean(), what:z.enum(["count","skills","history","all"]).default("count") }).strict(),
  z.object({ action: z.literal("goal"), goal: Goal.nullable() }).strict(),
  z.object({ action: z.literal("track"), decision: Decision }).strict(),
  z.object({ action: z.literal("forget"), jobId: z.uuid() }).strict(),
  z.object({ action: z.literal("acknowledge"), jobIds: z.array(z.uuid()).min(1).max(50) }).strict(),
]);
/** Why a skill comes first, in the same words on every page and in the chat's next steps.
 * `onPath`: the chosen path needs it, so it goes before a skill that more offers ask for. `before`: what came first until they tracked an offer. */
export type SkillReason = { jobIds: readonly string[]; why?: "goal" | "tracked"; onPath?: boolean; before?: string };
export const whyNext = ({ jobIds, why, onPath, before }: SkillReason) => {
  const others = jobIds.length - 1;
  if (why === "goal") return "You chose it as your priority, and none of your projects shows it yet.";
  const asked = why === "tracked" ? others > 0 ? `An offer you track and ${others} more ask for it` : "An offer you track asks for it"
    : others ? `${jobIds.length} of your live offers ask for it` : "One of your live offers asks for it";
  return `${asked}${onPath ? ", and your path needs it" : ""}. ${before ? `Before you tracked that offer, ${skillLabel(before)} came first. ` : ""}None of your projects shows it yet.`;
};
