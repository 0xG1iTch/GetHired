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
