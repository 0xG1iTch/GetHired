// UX-100: a personal plan for one role, built on a project the student already has. The model writes the words; skills, counts and links come from us.
import { z } from "zod";
import { knownSkills } from "@/lib/skills";
import { hasContact } from "@/lib/story";

const line = (max: number) => z.string().trim().min(3).max(max).refine((v) => !hasContact(v));
/** What the model returns. No limits here: some providers refuse them in a schema, so `Plan` checks them after. */
export const PlanDraft = z.object({
  position: z.string(),
  features: z.array(z.object({ title: z.string(), what: z.string(), why: z.string(), skills: z.array(z.string()), steps: z.array(z.string()), proof: z.string(), trend: z.number().nullable() })),
  hard: z.array(z.object({ skill: z.string(), why: z.string(), done: z.string() })),
  soft: z.array(z.object({ name: z.string(), why: z.string(), practise: z.string() })),
  weeks: z.array(z.object({ goal: z.string(), tasks: z.array(z.string()) })),
  say: z.string(),
});
const slugs = z.array(z.string()).transform((all) => [...new Set(all)].filter((s) => knownSkills.has(s)).slice(0, 5));
export const Plan = z.object({
  position: line(400),
  features: z.array(z.object({ title: line(90), what: line(400), why: line(300), skills: slugs, steps: z.array(line(200)).min(2).max(5), proof: line(260), trend: z.number().int().nullable() })).min(2).max(3),
  hard: z.array(z.object({ skill: z.string(), why: line(260), done: line(220) }))
    .transform((all) => all.filter((one, i) => knownSkills.has(one.skill) && all.findIndex((o) => o.skill === one.skill) === i).slice(0, 4))
    .refine((all) => all.length > 0),
  soft: z.array(z.object({ name: line(60), why: line(260), practise: line(260) })).min(1).max(3),
  weeks: z.array(z.object({ goal: line(140), tasks: z.array(line(200)).min(1).max(4) })).length(4),
  say: line(500),
});
export type Plan = z.infer<typeof Plan>;
/** `facts`: a copy of the research this plan points to with `trend`, so a later change to it never rewrites a plan. Plans from before UX-105 have none. */
export type SavedPlan = { facts?: { fact: string; source: string; url: string }[]; plan: Plan; project: string; read: boolean; asked: Record<string, number>; of: number; madeOn: string };
