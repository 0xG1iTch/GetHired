// UX-89: what is new at the companies whose offers a student tracks. No AI reads this: what a student follows never enters a prompt.
import { z } from "zod";
import { AppError, Slug, type Viewer } from "@/lib/contracts";
import { OWN_SOURCE } from "@/lib/offers";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { listJobs } from "./jobs";

type Client = Awaited<ReturnType<typeof requireIdentitySession>>["client"];
/** One new thing. `label` names it when it is the only one, `labels` when there are more: never a number (ARCH-52). */
export type Found = { companyId: string; at: string; label: string; labels: string; href: string };
export type NewsLine = { companyId: string; company: string; isFictional: boolean; at: string; links: { label: string; href: string }[] };
type Source = (viewer: Viewer, client: Client, companyIds: string[], since: string) => Promise<Found[]>;

const page = (companyId: string, part: string) => `/companies/${encodeURIComponent(companyId)}#${part}`;

/** Approved stories only. Row rules show `stories` to its author alone, so a student never hears about their own. */
const newStories: Source = async (_viewer, client, companyIds, since) => {
  const { data, error } = await client.from("story_versions").select("company_id,published_at,stories(id)").eq("status", "approved").in("company_id", companyIds).gt("published_at", since);
  databaseFailure(error);
  return (data ?? []).filter((row) => ![row.stories].flat().filter(Boolean).length).map(({ company_id: companyId, published_at: at }) => (
    { companyId, at, label: "A new student story", labels: "New student stories", href: page(companyId, "stories") }));
};
/** Live offers the student may read and has not saved, skipped or added. The company page shows them all, also outside their preferences. */
const newOffers: Source = async (viewer, client, companyIds, since) => {
  const { data, error } = await client.from("jobs").select("id,company_id,title,live_since,career_decisions(job_id),job_submissions(job_id)").neq("source_id", OWN_SOURCE).in("company_id", companyIds).gt("live_since", since);
  databaseFailure(error);
  const fresh = (data ?? []).filter((job) => ![job.career_decisions, job.job_submissions].flat().filter(Boolean).length);
  if (!fresh.length) return [];
  const live = new Set((await listJobs(viewer)).map((job) => job.id));
  return fresh.filter((job) => live.has(job.id)).map(({ company_id: companyId, live_since: at, title }) => (
    { companyId, at, label: `A new offer: ${title}`, labels: "New offers", href: page(companyId, "offers") }));
};
const sources: Source[] = [newStories, newOffers]; // one more kind of news is one more function here

/** One line for each company, the newest first, at most three. The others come once these are seen. */
export function newsLines(found: Found[][], seen: Map<string, string>, companies: { id: string; name: string; is_fictional: boolean }[]): NewsLine[] {
  return companies.flatMap(({ id, name, is_fictional }) => {
    const kinds = found.map((items) => items.filter((one) => one.companyId === id && Date.parse(one.at) > Date.parse(seen.get(id)!))).filter((items) => items.length);
    if (!kinds.length) return [];
    return [{ companyId: id, company: name, isFictional: is_fictional, at: kinds.flat().map((one) => one.at).reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)),
      links: kinds.map(([one, ...more]) => ({ label: more.length ? one.labels : one.label, href: one.href })) }];
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 3);
}

/** The offers a student still follows, with their company. A finished application is no longer followed. */
async function followed(viewer: Viewer) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("career_decisions").select("job_id,news_seen_at,jobs(company_id)").eq("user_id", user.id).in("stage", ["saved", "applied", "interview", "offer"]);
  databaseFailure(error);
  const rows = (data ?? []).flatMap((row) => {
    const job = row.jobs as unknown as { company_id: string } | null;
    return job ? [{ jobId: row.job_id as string, companyId: job.company_id, seenAt: row.news_seen_at as string }] : [];
  });
  return { client, user, rows };
}

export async function companyNews(viewer: Viewer): Promise<NewsLine[]> {
  const { client, rows } = await followed(viewer);
  if (!rows.length) return [];
  // The earliest mark of a company counts: tracking a second offer there never hides news they haven't seen.
  const seen = new Map<string, string>();
  for (const { companyId, seenAt } of rows) if (!seen.has(companyId) || Date.parse(seenAt) < Date.parse(seen.get(companyId)!)) seen.set(companyId, seenAt);
  const ids = [...seen.keys()], since = [...seen.values()].reduce((a, b) => (Date.parse(b) < Date.parse(a) ? b : a));
  const [companies, ...found] = await Promise.all([client.from("companies").select("id,name,is_fictional").in("id", ids), ...sources.map((read) => read(viewer, client, ids, since))]);
  databaseFailure(companies.error);
  return newsLines(found, seen, companies.data ?? []);
}

const Seen = z.array(z.object({ companyId: Slug, at: z.iso.datetime({ offset: true }) }).strict()).min(1).max(3);
/** Marks only what was on screen, up to its own time: something published since then still shows. */
export async function markNewsSeen(viewer: Viewer, input: unknown): Promise<void> {
  const parsed = Seen.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", "Reload the page, then try again.");
  const { client, user, rows } = await followed(viewer);
  for (const { companyId, at } of parsed.data) {
    const ids = rows.filter((row) => row.companyId === companyId).map((row) => row.jobId);
    if (ids.length) databaseFailure((await client.from("career_decisions").update({ news_seen_at: at }).eq("user_id", user.id).in("job_id", ids).lt("news_seen_at", at)).error);
  }
}
