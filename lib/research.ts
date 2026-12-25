// UX-105: published research about the job market in Morocco. The rules are here so the connector, the pages and the tests read the same ones.
import { z } from "zod";
import { StoryLink } from "./collected";

export const researchKinds = { figure: "Figure", news: "News", resource: "Resource" } as const;
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
/** `other` is the second value of a pair, named by `series`. The keys are in the order Postgres keeps them. */
const Point = z.strictObject({ label: text(1, 60), other: z.number().min(0).max(1e12).nullable().default(null), value: z.number().min(0).max(1e12) });
export const researchFacts = {
  kind: z.enum(["figure", "news", "resource"]), title: text(5, 140), detail: text(10, 500), points: z.array(Point).max(12), series: z.array(text(1, 40)).max(2).refine((s) => s.length !== 1, "Give two names, or none."),
  unit: z.string().trim().max(20), skills: z.array(z.string()).max(15), cv: z.boolean(), source: text(2, 120), url: StoryLink, published_on: z.iso.date("Write dates as YYYY-MM-DD."), data_from: z.string().trim().max(120),
};
/** What only shows when the facts are read together. Null when they fit. */
export function researchProblem(r: { points: { other: number | null }[]; series: string[]; published_on: string }, today = new Date().toISOString().slice(0, 10)): string | null {
  if (r.published_on > today) return "published_on is in the future.";
  if (r.points.some((p) => (p.other === null) !== (r.series.length === 0))) return "With two series, each point needs value and other. With none, leave other out.";
  return null;
}
export const ResearchInput = z.strictObject(researchFacts);
export const Research = z.object({ ...researchFacts, id: z.string(), checked_on: z.string() });
export type Research = z.infer<typeof Research>;
/** The ones that name a skill of this target first, then the newest. */
export const researchFor = (all: readonly Research[], skills: readonly string[]) => { const hits = (r: Research) => r.skills.filter((s) => skills.includes(s)).length;
  return all.filter((r) => r.cv).toSorted((a, b) => hits(b) - hits(a) || b.published_on.localeCompare(a.published_on)); };
