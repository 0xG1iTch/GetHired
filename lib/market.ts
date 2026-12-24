// What employers ask for, counted from their real offers. Nothing here is a list we wrote: it moves when the offers move.
import type { Job } from "./contracts";
import { roleOfOffer, type Role } from "./roles";

export type Offer = Pick<Job, "title" | "field" | "requiredSkills" | "tasks" | "postedOn" | "engagement">;
export type Ask = { skill: string; offers: number };
const vague = new Set(["automation"]); // a word in almost every listing: true, and no help in choosing what to learn
const named = (job: Offer) => new Set([...job.requiredSkills, ...job.tasks].filter((skill) => !vague.has(skill)));
/** Each skill once per offer, the most asked first. */
export function asks(jobs: readonly Offer[]): Ask[] {
  const count = new Map<string, number>();
  for (const job of jobs) for (const skill of named(job)) count.set(skill, (count.get(skill) ?? 0) + 1);
  return [...count].map(([skill, offers]) => ({ skill, offers })).toSorted((a, b) => b.offers - a.offers || a.skill.localeCompare(b.skill));
}
/** The kinds of work behind a set of offers, the most common first. */
export function rolesAsked(jobs: readonly Offer[]): { role: Role; offers: number }[] {
  const found = jobs.flatMap((job) => roleOfOffer(job) ?? []);
  return [...Map.groupBy(found, (role) => role.id).values()].map((same) => ({ role: same[0], offers: same.length })).toSorted((a, b) => b.offers - a.offers);
}
const DAY = 86_400_000, RECENT = 21, ENOUGH = 8;
/** Skills asked for clearly more often in the last three weeks than before. Empty until both sides have enough offers to compare. */
export function rising(jobs: readonly Offer[], today: string, limit = 3): Ask[] {
  const since = new Date(Date.parse(today) - RECENT * DAY).toISOString().slice(0, 10), now = jobs.filter((j) => j.postedOn >= since), before = jobs.filter((j) => j.postedOn < since);
  if (now.length < ENOUGH || before.length < ENOUGH) return [];
  const share = (list: readonly Offer[], skill: string) => list.filter((j) => named(j).has(skill)).length / list.length;
  return asks(now).filter((a) => a.offers >= 3).map((a) => ({ ...a, up: share(now, a.skill) - share(before, a.skill) })).filter((a) => a.up >= 0.1).toSorted((a, b) => b.up - a.up).slice(0, limit).map(({ skill, offers }) => ({ skill, offers }));
}
/** Three kinds of work or more, none of them half of its offers: a consulting firm or a big group, where one stack says little. */
export function isBroad(jobs: readonly Offer[]): boolean {
  const kinds = rolesAsked(jobs);
  return kinds.length >= 3 && kinds[0].offers * 2 <= jobs.length;
}

// UX-99: the market over time.
export type Count = { kind: "all" | "type" | "field" | "city" | "skill"; what: string; offers: number };
export type By = "day" | "week" | "month";
export const periods: Record<By, { label: string; days: number; columns: number; before: string }> = {
  day: { label: "Day", days: 1, columns: 14, before: "yesterday" }, week: { label: "Week", days: 7, columns: 8, before: "a week ago" }, month: { label: "Month", days: 30, columns: 6, before: "30 days ago" } };
export const daysBefore = (today: string, days: number) => new Date(Date.parse(today) - days * DAY).toISOString().slice(0, 10);
/** One day of the market in counts. Each skill once per offer. */
export function countMarket(jobs: readonly (Offer & Pick<Job, "city">)[]): Count[] {
  const by = (kind: Count["kind"], values: (string | null)[]) => [...Map.groupBy(values.filter((v) => !!v), (v) => v!)].map(([what, all]) => ({ kind, what, offers: all.length }));
  return [...(jobs.length ? [{ kind: "all" as const, what: "live", offers: jobs.length }] : []), ...by("type", jobs.map((j) => j.engagement)), ...by("field", jobs.map((j) => j.field)), ...by("city", jobs.map((j) => j.city?.slice(0, 60) ?? null)), ...asks(jobs).map(({ skill, offers }) => ({ kind: "skill" as const, what: skill, offers }))];
}
/** What moved between two days, the biggest move first. Something that left the list goes down to 0. */
export function moves(now: readonly Count[], then: readonly Count[], kind: Count["kind"]): { what: string; offers: number; by: number }[] {
  const was = new Map(then.filter((c) => c.kind === kind).map((c) => [c.what, c.offers])), is = new Map(now.filter((c) => c.kind === kind).map((c) => [c.what, c.offers]));
  return [...new Set([...is.keys(), ...was.keys()])].map((what) => ({ what, offers: is.get(what) ?? 0, by: (is.get(what) ?? 0) - (was.get(what) ?? 0) })).filter((m) => m.by !== 0).toSorted((a, b) => Math.abs(b.by) - Math.abs(a.by) || b.offers - a.offers || a.what.localeCompare(b.what));
}
/** Offers by the day the employer posted them, in columns that end today. */
export function posted(jobs: readonly Pick<Job, "postedOn">[], by: By, today: string): { from: string; to: string; offers: number }[] {
  const { days, columns } = periods[by];
  return Array.from({ length: columns }, (_, i) => { const to = daysBefore(today, days * (columns - 1 - i)), from = daysBefore(to, days - 1); return { from, to, offers: jobs.filter((j) => j.postedOn >= from && j.postedOn <= to).length }; });
}
