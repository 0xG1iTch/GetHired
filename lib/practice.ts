// UX-104: which coding pattern to practise next, from what the student says they know. Fixed rules, no AI. The order and the picks per field are our own suggestion, never an employer's list.
import { z } from "zod";
import { patterns } from "./learn";
import type { Role } from "./roles";

export const levels = ["new", "shaky", "solid"] as const;
export type Level = (typeof levels)[number];
const Practice = z.object({ marks: z.record(z.string(), z.object({ level: z.enum(levels), on: z.iso.date() })), interview: z.union([z.literal(""), z.iso.date()]).catch("") });
/** `on`: the day of the mark. A pattern with no mark is new. */
export type Practice = z.infer<typeof Practice>;
export const noPractice: Practice = { marks: {}, interview: "" };
/** What the browser kept. Null when there is nothing we can read. */
export function readPractice(text: string | null): Practice | null {
  try { return Practice.safeParse(JSON.parse(text ?? "null")).data ?? null; } catch { return null; }
}

type Pattern = (typeof patterns)[number];
export type Step = { pattern: Pattern; state: "ready" | "waiting" | "blocked" | "solid"; why: string; fits: boolean };
const picks: Record<Role["field"], readonly string[]> = {
  backend: ["hash-maps", "linked-lists"], systems: ["stack", "linked-lists"], devops: ["binary-search", "graphs"],
  frontend: ["stack", "graphs"], fullstack: ["hash-maps", "graphs"], "data-ai": ["hash-maps", "heap"],
};
const byId = new Map(patterns.map((one) => [one.id, one]));
const buildsOn = (one: Pattern, id: string): boolean => one.after.some((basic) => basic === id || buildsOn(byId.get(basic)!, id));
const between = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Days until the interview. Null without a date, or once it has passed. */
export function daysLeft(interview: string, today: string): number | null {
  const days = between(today, interview);
  return days >= 0 ? days : null;
}

/** Every pattern once, the next one first. `fits` is false for what one problem a day can't reach before the interview. */
export function practiceOrder({ marks, interview }: Practice, today: string, role?: Pick<Role, "title" | "field">): Step[] {
  const left = daysLeft(interview, today), gap = left !== null && left <= 7 ? 1 : 3; // days before a shaky pattern comes back
  const level = (id: string): Level => marks[id]?.level ?? "new";
  const wanted = (one: Pattern) => role ? picks[role.field].map((id) => byId.get(id)!).find((pick) => pick === one || (level(pick.id) !== "solid" && buildsOn(pick, one.id))) : undefined;
  const look = (one: Pattern): Omit<Step, "fits"> & { rank: number } => {
    const missing = one.after.filter((id) => level(id) !== "solid").map((id) => byId.get(id)!.title), pick = wanted(one);
    if (level(one.id) === "solid") return { pattern: one, state: "solid", rank: 5, why: "Solid. Nothing to do for now." };
    if (missing.length) return { pattern: one, state: "blocked", rank: pick ? 3 : 4, why: `It builds on ${missing.join(" and ")}. Get that solid first.` };
    if (level(one.id) === "shaky") {
      const ago = Math.max(0, between(marks[one.id].on, today)); // a clock moved back must not hide it for long
      return ago >= gap ? { pattern: one, state: "ready", rank: 0, why: `You marked it Shaky ${many(ago, "day")} ago. Time to review it.` }
        : { pattern: one, state: "waiting", rank: 2, why: `Shaky. Review it again in ${many(gap - ago, "day")}.` };
    }
    const why = !role || !pick ? one.after.length ? "New, and you know what it builds on." : "New, and you can start it with no other pattern."
      : pick === one ? `New. We suggest it early for this role: ${role.title}.` : `New. It leads to ${pick.title}, which we suggest for this role: ${role.title}.`;
    return { pattern: one, state: "ready", rank: pick ? 1 : 1.5, why };
  };
  const rest = patterns.map(look).sort((a, b) => a.rank - b.rank), steps: Step[] = [];
  let problems = 0;
  while (rest.length) {
    // The best one whose basics are solid or already above it. There is always one, because `after` only points up the list.
    const at = rest.findIndex(({ pattern }) => !rest.some((other) => other.state !== "solid" && pattern.after.includes(other.pattern.id)));
    const [{ pattern, state, why }] = rest.splice(at, 1);
    steps.push({ pattern, state, why, fits: left === null || state === "solid" || problems < Math.max(1, left) });
    if (state !== "solid") problems += pattern.problems.length;
  }
  return steps;
}
