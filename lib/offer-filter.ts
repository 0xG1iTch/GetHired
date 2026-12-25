// UX-103: narrow and order the offers on screen. Each choice shows how many offers it leaves, so no choice leads to an empty page.
import type { Job } from "./contracts";
import { roleOfOffer, roles } from "./roles";

export const sorts = { history: "Recommended", date: "Newest first", fit: "Best fit only" } as const;
export type Sort = keyof typeof sorts;
export const sortOf = (value: unknown): Sort => value === "date" || value === "fit" ? value : "history";
export const sinces = { "1": "Last 24 hours", "7": "Last 7 days", "30": "Last 30 days" } as const;
export type Since = keyof typeof sinces;
type Listed = { job: Pick<Job, "title" | "field" | "requiredSkills" | "tasks" | "postedOn"> };

const recent = (job: Listed["job"], since: Since | "", now: number) => !since || now - Date.parse(job.postedOn) <= Number(since) * 864e5 + (since === "1" ? 864e5 : 0); // a posting date has no hour, so yesterday counts
const roleIs = (job: Listed["job"], role: string) => !role || roleOfOffer(job)?.id === role;
export function filterOffers<T extends Listed>(all: readonly T[], { role, since, sort }: { role: string; since: Since | ""; sort: Sort }, now = Date.now()) {
  const inTime = all.filter((one) => recent(one.job, since, now)), inRole = all.filter((one) => roleIs(one.job, role)), found = inTime.filter((one) => roleIs(one.job, role));
  return {
    found: sort === "date" ? found.toSorted((a, b) => Date.parse(b.job.postedOn) - Date.parse(a.job.postedOn)) : found, // equal dates keep the recommended order
    roles: roles.map((one) => ({ id: one.id, title: one.title, count: inTime.filter(({ job }) => roleIs(job, one.id)).length })).filter((one) => one.count || one.id === role),
    sinces: (Object.keys(sinces) as Since[]).map((id) => ({ id, title: sinces[id], count: inRole.filter(({ job }) => recent(job, id, now)).length })),
  };
}
