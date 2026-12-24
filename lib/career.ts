import { z } from "zod";
import { Slug } from "./contracts";

export const Goal = z.object({ skill: Slug.max(64), targetDay: z.iso.date().nullable() }).strict();
export type Goal = z.infer<typeof Goal>;
export const Stage = z.enum(["seen","dismissed","saved","applied","interview","offer","accepted","rejected","withdrawn"]);
export const Decision = z.object({
  jobId: z.uuid(), stage: Stage, followUp: z.iso.date().nullable(),
}).strict().refine(d => !d.followUp || ["saved","applied","interview","offer"].includes(d.stage));
export type Decision = z.infer<typeof Decision>;
export const CareerChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), experienceId:z.uuid(), enabled:z.boolean() }).strict(),
  z.object({ action: z.literal("goal"), goal: Goal.nullable() }).strict(),
  z.object({ action: z.literal("track"), decision: Decision }).strict(),
  z.object({ action: z.literal("forget"), jobId: z.uuid() }).strict(),
  z.object({ action: z.literal("acknowledge"), jobIds: z.array(z.uuid()).min(1).max(50) }).strict(),
]);
/** Why a skill comes first, in the same words on every page and in the chat's next steps. */
export type SkillReason = { jobIds: readonly string[]; why?: "goal" | "tracked" };
export const whyNext = ({ jobIds, why }: SkillReason) => `${why === "goal" ? "You chose it as your priority" : why === "tracked" ? `An offer you track asks for it${jobIds.length > 1 ? `, and ${jobIds.length - 1} more ${jobIds.length === 2 ? "does" : "do"}` : ""}`
  : jobIds.length === 1 ? "One of your live offers asks for it" : `${jobIds.length} of your live offers ask for it`}, and none of your projects shows it yet.`;
