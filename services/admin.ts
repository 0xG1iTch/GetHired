// Owner: Aymane. What a reviewer can do from an assistant (docs/admin-mcp.md). It adds through the same functions as the site, so nothing the site
// would refuse can get in. Every change is checked, written to a log with what was there before, and can be undone.
import { crc32 } from "node:zlib";
import { z } from "zod";
import { emailLink, isEmail } from "@/lib/apply";
import { cityIn, findCity, isAnywhere } from "@/lib/cities";
import { CollectedInput, sources, storyFacts } from "@/lib/collected";
import { AppError, type Company, type Viewer } from "@/lib/contracts";
import { canonicalLink, type EventKey, type OfferKey, sameLink, similarEvents, similarOffers } from "@/lib/duplicates";
import { findCompany, similarCompanies } from "@/lib/experience";
import { logoOf } from "@/lib/logos";
import { asks, countMarket, daysBefore, moves, type Offer, periods, rising } from "@/lib/market";
import { marketOn } from "./market";
import { OWN_SOURCE } from "@/lib/offers";
import { companyPage } from "@/lib/people-links";
import { knownSkills, toSkill } from "@/lib/skills";
import { researchFacts, ResearchInput, researchProblem } from "@/lib/research";
import { formStoriesAt } from "@/lib/survey";
import { CompanyInput, isLogo, listCompanies, listCompaniesToReview, reviewCompany, submitCompany } from "./companies";
import { addEvent, EventFacts, EventInput, listEvents, listEventsToReview, reviewEvent } from "./events";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { listJobs } from "./jobs";
import { checkOffers, lastCheck, settle, SKIP } from "./offer-check";
import { addOffer, cantPublish, listOffersToReview, OfferInput, reviewOffer } from "./offers";
import { readSettings } from "./settings";
import { listStoriesToReview } from "./stories";

export type Kind = "offer" | "event" | "company" | "story" | "research";
const A: Record<Kind, string> = { offer: "an offer", event: "an event", company: "a company", story: "a collected story", research: "a research item" };
const tables = { offer: "jobs", event: "events", company: "companies", story: "collected_stories", research: "research" } as const;
const shown = {
  offer: "id,title,company_id,field,engagement,city,remote,required_skills,preferred_skills,tasks,education_text,monthly_mad,min_years,starts_on,posted_on,expires_on,last_checked_at,apply_url,source_id,hidden",
  event: "id,title,kind,organizer,about,topics,starts_on,ends_on,register_by,place,city,country,url,published,checked_on",
  company: "id,name,website,careers_url,sector,about,cities,logo,hires,country,apply_email,linkedin,facts_checked_on,company_aliases(alias)",
  story: "id,title,company_id,kind,field,source,url,agreed_on,from_1337,year,route,steps,asked,ending,advice,published",
  research: "id,kind,title,detail,points,series,unit,skills,cv,source,url,published_on,data_from,checked_on,published",
} as const;
type Row = Record<string, unknown> & { id: string };
export const name = (row: Row) => String(row.title ?? row.name ?? row.id);
const today = () => new Date().toISOString().slice(0, 10);
/** A picture is long and says nothing to an assistant, so it only learns that there is one. */
const light = <T extends object | null>(row: T): T => String((row as Row | null)?.logo ?? "").startsWith("data:") ? { ...row, logo: "a picture of their own" } : row;
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Asked again on every call: a reviewer who was removed a minute ago can do nothing. */
export async function reviewer(viewer: Viewer) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("reviewers").select("user_id").eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("forbidden", "Only GetHired reviewers can do this.");
  return { user, db: importClient() };
}
type Db = ReturnType<typeof importClient>;
/** Never a student's private offer, a company nobody confirmed, or the fictional demo. */
export async function rows(db: Db, kind: Kind, id?: string): Promise<Row[]> {
  let query = db.from(tables[kind] as string).select(shown[kind] as string).limit(1000);
  if (kind === "offer") query = query.neq("source_id", OWN_SOURCE).eq("is_fictional", false);
  if (kind === "company") query = query.eq("reviewed", true).eq("is_fictional", false);
  if (id !== undefined) query = query.eq("id", id);
  const { data, error } = await query;
  if (error?.code === "22P02") return []; // not even the shape of an id
  databaseFailure(error);
  const found = (data ?? []) as unknown as Row[];
  return kind === "company" ? found.map(({ company_aliases: also, ...row }) => ({ ...row, other_names: ((also ?? []) as { alias: string }[]).map((a) => a.alias).toSorted() }) as Row) : found;
}
async function one(db: Db, kind: Kind, id: string): Promise<Row> {
  const [row] = await rows(db, kind, id);
  if (!row) throw new AppError("not-found", `No ${kind} has this id. Use find to get it.`);
  return row;
}
export const state = (kind: Kind, row: Row) => kind === "offer" ? row.hidden ? "closed by a reviewer" : row.expires_on && String(row.expires_on) < today() ? "expired" : "live" : kind === "company" ? "listed" : row.published ? "published" : "hidden";

export async function find(viewer: Viewer, kind: Kind, text: string, limit: number) {
  const { db } = await reviewer(viewer), [all, companies] = await Promise.all([rows(db, kind), kind === "offer" || kind === "story" ? rows(db, "company") : []]);
  const names = new Map(companies.map((c) => [c.id, String(c.name)])), wanted = plain(text).split(/\s+/).filter(Boolean);
  const found = all.map((row) => ({ row, company: names.get(String(row.company_id)) })).filter(({ row, company }) => { const said = plain([name(row), company, row.city, row.organizer, row.sector, row.required_skills, row.cities, row.other_names, row.steps, row.asked, row.advice, row.detail, row.source, row.skills].flat().join(" ")); return wanted.every((w) => said.includes(w)); });
  return { total: found.length, items: found.slice(0, limit).map(({ row, company }) => ({ id: row.id, name: name(row), ...(company && { company }), ...(kind === "offer" && { type: row.engagement, posted: row.posted_on }), ...(kind === "event" && { starts: row.starts_on }), ...(kind === "story" && { about: row.kind, source: row.source, link: row.url }), ...(kind === "research" && { about: row.kind, source: row.source, link: row.url, published: row.published_on, data_from: row.data_from, checked_on: row.checked_on }), ...(kind === "company" ? { sector: row.sector } : { city: row.city }), state: state(kind, row) })) };
}
export async function get(viewer: Viewer, kind: Kind, id: string) {
  const { db } = await reviewer(viewer), row = await one(db, kind, id);
  if (kind === "story") return { ...row, state: state(kind, row), missing: gapsOf(row) };
  if (kind !== "company") return { ...light(row), state: state(kind, row) };
  const live = (await rows(db, "offer")).filter((o) => o.company_id === id && state("offer", o) === "live");
  return { ...light(row), state: state(kind, row), missing: missingOf(row), stories: (await storiesBy(db)).get(id) ?? 0, live_offers: live.length, stack_from_live_offers: asks(live.map(asOffer)) };
}
const asOffer = (o: Row) => ({ title: o.title, field: o.field, engagement: o.engagement, requiredSkills: o.required_skills ?? [], tasks: o.tasks ?? [], postedOn: o.posted_on ?? "", city: o.city ?? null }) as Offer & { city: string | null };
const empty = (value: unknown) => value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
export const missingOf = (c: Row) => ["website", "careers_url", "linkedin", "sector", "about", "cities", "hires", "logo"].filter((fact) => empty(c[fact]) && !(fact === "logo" && logoOf(c.id)));
/** What a collected story doesn't say. The person who told it may know. */
const gapsOf = (s: Row | Record<string, unknown>) => ["field", "year", "from_1337", "route", "steps", "asked", "ending", "advice"].filter((fact) => empty(s[fact]));
/** How many stories every student can already read about each company: published here, collected by us, or from the student form. */
export async function storiesBy(db: Db): Promise<Map<string, number>> {
  const [ours, { data, error }] = await Promise.all([rows(db, "story"), db.from("story_versions").select("company_id").eq("status", "approved").limit(1000)]);
  databaseFailure(error);
  const count = new Map<string, number>(), add = (id: string, n = 1) => count.set(id, (count.get(id) ?? 0) + n);
  for (const s of [...ours.filter((o) => o.published), ...(data ?? [])]) add(String(s.company_id));
  for (const c of await rows(db, "company")) { const told = formStoriesAt(c.id).length; if (told) add(c.id, told); }
  return count;
}
/** Companies students can apply to now and read no story about, the ones with most live offers first. */
export async function storyGaps(viewer: Viewer, limit: number, skip: number) {
  const { db } = await reviewer(viewer), [companies, offers, stories] = await Promise.all([rows(db, "company"), rows(db, "offer"), storiesBy(db)]);
  const live = Map.groupBy(offers.filter((o) => state("offer", o) === "live"), (o) => o.company_id);
  const list = companies.filter((c) => live.has(c.id) && !stories.has(c.id)).map((c) => ({ id: c.id, name: name(c), website: c.website ?? null, live_offers: live.get(c.id)!.length })).toSorted((a, b) => b.live_offers - a.live_offers || a.name.localeCompare(b.name));
  return { total: list.length, companies: list.slice(skip, skip + limit), next: "Search the web for stories their interns, employees or candidates published themselves. Nothing found is a normal answer: say so and add nothing." };
}
/** Listed companies with something missing, the ones students can apply to now first. */
export async function incomplete(viewer: Viewer, limit: number, skip: number) {
  const { db } = await reviewer(viewer), [companies, offers] = await Promise.all([rows(db, "company"), rows(db, "offer")]);
  const live = Map.groupBy(offers.filter((o) => state("offer", o) === "live"), (o) => o.company_id);
  const list = companies.map((c) => ({ id: c.id, name: name(c), website: c.website ?? null, live_offers: live.get(c.id)?.length ?? 0, missing: missingOf(c) })).filter((c) => c.missing.length > 0).toSorted((a, b) => b.live_offers - a.live_offers || a.name.localeCompare(b.name));
  return { total: list.length, companies: list.slice(skip, skip + limit) };
}
/** Each look-alike pair once. */
const pairs = <T extends { id: string | null; row: Row }>(groups: T[][], like: (item: T, all: T[]) => T[]) => groups.flatMap((all) => all.flatMap((item) => like(item, all).filter((twin) => item.id! < twin.id!).map((twin) => [item, twin].map(({ row }) => ({ ...label({ row }), city: row.city ?? null, link: row.apply_url ?? row.url, posted_or_starts: row.posted_on ?? row.starts_on ?? null }))))).slice(0, 15);
/** What may be out of date. The site already leaves out events that are over and offers past their closing day; the rest needs somebody to open the link. */
export async function cleanup(viewer: Viewer) {
  const { db } = await reviewer(viewer), [offers, events] = await Promise.all([rows(db, "offer"), rows(db, "event")]), now = today();
  const some = (list: Row[], by: string, fields: string[]) => ({ count: list.length, first: list.toSorted((a, b) => String(a[by] ?? "").localeCompare(String(b[by] ?? ""))).slice(0, 15).map((row) => ({ id: row.id, name: name(row), ...Object.fromEntries(fields.map((f) => [f, row[f] ?? null])) })) });
  const live = offers.filter((o) => state("offer", o) === "live"), shownEvents = events.filter((e) => e.published), over = (e: Row) => !!e.starts_on && String(e.ends_on ?? e.starts_on) < now;
  const old = (o: Row) => String(o.last_checked_at ?? "").slice(0, 10) < inDays(-14);
  return { today: now,
    offers_nobody_checked_for_14_days: some(live.filter(old), "last_checked_at", ["apply_url", "posted_on", "last_checked_at"]),
    offers_posted_over_60_days_ago_but_still_on_the_employers_site: some(live.filter((o) => !old(o) && String(o.posted_on ?? now) < inDays(-60)), "posted_on", ["apply_url", "posted_on", "last_checked_at"]),
    offers_past_their_closing_day: { ...some(offers.filter((o) => state("offer", o) === "expired"), "expires_on", ["expires_on"]), students_see_them: false },
    events_over: { ...some(shownEvents.filter(over), "starts_on", ["starts_on", "ends_on"]), students_see_them: false },
    events_with_registration_closed: some(shownEvents.filter((e) => !over(e) && e.register_by && String(e.register_by) < now), "register_by", ["url", "register_by", "starts_on"]),
    // The same page, or a close title at the same company in the same city. A person decides which one stays.
    offers_that_look_the_same: pairs([...Map.groupBy(live.map(asKey), (o) => o.companyId).values()], (o, all) => similarOffers(o, all, 5)), events_that_look_the_same: pairs([shownEvents.filter((e) => !over(e)).map(asEvent)], (e, all) => similarEvents(e, all, 5)),
    events_without_a_date: some(shownEvents.filter((e) => !e.starts_on), "title", ["url"]) };
}
/** The site a company has to itself, or "": a LinkedIn page belongs to LinkedIn. */
function ownSite(url: unknown): string {
  const host = URL.canParse(String(url)) ? new URL(String(url)).hostname.replace(/^www\./, "") : "";
  return /(^|\.)(linkedin|facebook|instagram|google|github|indeed|rekrute|emploi|welcometothejungle|glassdoor)\./.test(host) ? "" : host;
}
const iconOf = (host: string) => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
/** The icon of the company's own site. A fixed service fetches it and answers with a PNG, so this server never opens an address somebody typed. */
async function siteLogo(website: unknown): Promise<string> {
  const host = ownSite(website);
  if (!host) throw new AppError("invalid", "logo auto needs the company's own website, not a LinkedIn or a job board page.");
  const answer = await fetch(iconOf(host), { signal: AbortSignal.timeout(5000) }).catch(() => null), png = answer?.ok ? Buffer.from(await answer.arrayBuffer()) : null, logo = png ? `data:image/png;base64,${png.toString("base64")}` : "";
  if (!png || logo.length > 40_000 || !isLogo(logo) || png.readUInt32BE(16) < 48) throw new AppError("invalid", `${host} gives no clear logo. Send their real one as a small PNG, or leave it out.`);
  return logo;
}

// ---- Adding: the site's own path, then its own review ----

/** The usual name of the city, or "" when the offer names none. The form asks the student if it is in Morocco. Here the city has to show it (SRC-01). */
function inMorocco(city: string, remote: boolean): string {
  if (!city.trim() || isAnywhere(city)) return "";
  const known = findCity(city) ?? cityIn(city);
  if (!known && !remote) throw new AppError("invalid", `${city} isn't a Moroccan city we know. We only publish offers in Morocco, or remote from Morocco. If it is in Morocco, give the nearest main city.`);
  return known || city;
}
/** An assistant copies the picture letter by letter, and one wrong letter shows everyone a broken logo. Each part of a PNG carries its own checksum. */
function arrivedWhole(logo: string): boolean {
  const png = Buffer.from(logo.slice(logo.indexOf(",") + 1), "base64");
  for (let at = 8; at + 12 <= png.length;) {
    const end = at + 8 + png.readUInt32BE(at);
    if (end + 4 > png.length || crc32(png.subarray(at + 4, end)) !== png.readUInt32BE(end)) return false;
    if (png.toString("latin1", at + 4, at + 8) === "IEND") return true;
    at = end + 4;
  }
  return false;
}
const Logo = CompanyInput.shape.logo.refine((l) => !l || (l.startsWith("/") ? logoOf(l.slice(7, -4)) !== null : arrivedWhole(l)), "This logo is damaged or isn't one of our files. Send it again as a smaller PNG.");
// ---- Do we have this company? Names, websites and LinkedIn pages are compared here, without AI and without opening anything ----

const common = new Set("sa sarl sarlau sas sasu ltd llc inc plc gmbh maroc morocco group groupe engineering technology technologies technologie company societe the le la les de du des et and".split(" "));
/** The words that name a company, without accents, legal forms and words many companies share. */
function core(company: string): string[] {
  const all = plain(company).split(/[^a-z0-9]+/).filter(Boolean), own = all.filter((w) => !common.has(w));
  return own.length ? own : all;
}
/** How many letters to change, add or drop to turn one name into the other. */
function typos(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
/** The same words, one name inside the other as whole words, or a small spelling difference. */
function closeNames(a: string, b: string): boolean {
  const [short, long] = [core(a), core(b)].toSorted((x, y) => x.join("").length - y.join("").length), letters = short.join("");
  if (letters.length < 2) return false;
  return letters === long.join("") || ` ${long.join(" ")} `.includes(` ${short.join(" ")} `) || (letters.length > 4 && typos(letters, long.join("")) <= (letters.length > 8 ? 2 : 1));
}
const namesOf = (c: Row) => [name(c), ...((c.other_names ?? []) as string[])];
const asCompany = (c: Row): Company => ({ id: c.id, name: name(c), aliases: (c.other_names ?? []) as string[], isFictional: false });
type Asked = { name: string; website?: string | null; linkedin?: string | null };
/** Every listed company this one may be. `same` has exactly this name, `page` shares its website or LinkedIn page, `close` only sounds like it. */
function lookFor(asked: Asked, listed: Row[]) {
  const companies = listed.map(asCompany), same = listed.find((c) => c.id === findCompany(asked.name, companies)?.id), host = ownSite(asked.website), others = listed.filter((c) => c !== same);
  const page = others.flatMap((row) => host && ownSite(row.website) === host ? [{ row, shared: `already has the website ${host}` }] : asked.linkedin && row.linkedin === asked.linkedin ? [{ row, shared: "already has this LinkedIn page" }] : []);
  const hinted = new Set(similarCompanies(asked.name, companies, 5).map((c) => c.id));
  return { same, page, close: others.filter((c) => !page.some((p) => p.row === c) && (hinted.has(c.id) || namesOf(c).some((n) => closeNames(n, asked.name)))).slice(0, 5) };
}
/** Why a reviewer refused this company before, or null. Never who sent it. */
async function refusedBefore(db: Db, asked: Asked): Promise<{ reason: string | null } | null> {
  const { data, error } = await db.from("companies").select("id,name,website,linkedin,company_submissions(reason)").eq("refused", true).limit(1000);
  databaseFailure(error);
  const wanted = core(asked.name).join(""), host = ownSite(asked.website);
  const found = ((data ?? []) as unknown as Row[]).find((c) => core(name(c)).join("") === wanted || (host && ownSite(c.website) === host) || (asked.linkedin && c.linkedin === asked.linkedin));
  return found ? { reason: ((found.company_submissions ?? []) as { reason: string | null }[]).find((s) => s.reason)?.reason ?? null } : null;
}
const OVERRIDE = "ask the person, then send is_new_company: true";
const why = (reason: string | null) => reason ? `: ${reason}` : ", without a reason";
/** "ALTEN Maroc" is ALTEN. The person says so, nothing is joined, copied or created by a guess. */
async function settleCompany(db: Db, asked: Asked, isNew: boolean | undefined): Promise<void> {
  if (isNew) return;
  const { page, close } = lookFor(asked, await rows(db, "company"));
  if (page.length) throw new AppError("invalid", `${page.map(({ row, shared }) => `${name(row)} (${row.id}) ${shared}`).join(". ")}. Is it the same company? Then use that exact name. If not, ${OVERRIDE}.`);
  if (close.length) throw new AppError("invalid", `We may already know ${asked.name}: ${close.map(name).join(", ")}. Use that exact name, or ${OVERRIDE}.`);
  const refused = await refusedBefore(db, asked);
  if (refused) throw new AppError("invalid", `A reviewer refused ${asked.name} before${why(refused.reason)}. To add it anyway, ${OVERRIDE}.`);
}
/** The first step for every pasted offer: do we have its company, under this name or another one? */
const LOOK = "No student can read a story about it yet: search the web for one people published, and propose it with add_story.";
export async function checkCompany(viewer: Viewer, input: { name: string; website?: string; linkedin?: string }) {
  const { db } = await reviewer(viewer), website = input.website?.trim(), linkedin = companyPage(input.linkedin ?? "");
  if (input.linkedin?.trim() && !linkedin) throw new AppError("invalid", "linkedin must be the company's own page, such as https://www.linkedin.com/company/name, never one person's profile.");
  const asked = { name: input.name, website: website && !website.includes("://") ? `https://${website}` : website, linkedin }, { same, page, close } = lookFor(asked, await rows(db, "company")), stories = await storiesBy(db);
  const card = (c: Row) => ({ id: c.id, name: name(c), other_names: c.other_names, website: c.website ?? null, linkedin: c.linkedin ?? null, missing: missingOf(c), stories: stories.get(c.id) ?? 0 });
  const askFirst = "Show the person both. The same company: use the name we have, and record the other one with change (other_names). A different one: add it with is_new_company: true.";
  if (same) {
    const alias = !findCompany(asked.name, [{ ...asCompany(same), aliases: [] }]), missing = missingOf(same), ours = ownSite(same.website), theirs = ownSite(asked.website);
    const differs = [ours && theirs && ours !== theirs && `website: we have ${ours}, you gave ${theirs}`, same.linkedin && linkedin && same.linkedin !== linkedin && `LinkedIn page: we have ${String(same.linkedin)}, you gave ${linkedin}`].filter((d) => !!d);
    return { answer: alias ? "known under another name" : "known", say: `${alias ? `${asked.name} is another name of ${name(same)}, which we have.` : `We have ${name(same)}.`} ${missing.length ? `Still missing: ${missing.join(", ")}.` : "Nothing is missing."}`,
      ...(differs.length > 0 && { conflict: `${differs.join(". ")}. It moved, or it is another company with the same name.` }), companies: [card(same)], ...(page.length + close.length > 0 && { other_companies_with_a_close_name: [...page.map((p) => p.row), ...close].map((c) => ({ id: c.id, name: name(c) })) }),
      next: `${differs.length ? "Ask the person about the conflict first. " : ""}Use the name ${name(same)} in add_offer.${missing.length ? " Search its official pages for what is missing, then change." : ""}${stories.has(same.id) ? "" : ` ${LOOK}`}` };
  }
  if (page.length) return { answer: "same website or LinkedIn page, different name", say: `We don't have the name ${asked.name}, but ${page.map(({ row, shared }) => `${name(row)} ${shared}`).join(", and ")}. It may be a new name, a branch or a sister company.`, companies: [...page.map((p) => p.row), ...close].map(card), next: askFirst };
  if (close.length) return { answer: "similar names", say: `We don't have ${asked.name}, but we have ${close.map(name).join(", ")}.`, companies: close.map(card), next: askFirst };
  const refused = await refusedBefore(db, asked);
  if (refused) return { answer: "refused earlier", say: `A reviewer refused ${asked.name} before${why(refused.reason)}.`, companies: [], next: "Tell the person why. Add it only if they still want it, with is_new_company: true." };
  return { answer: "new", say: `We don't have ${asked.name}, and nothing looks like it.`, companies: [], next: "Search the web for its official pages: website, careers page, LinkedIn page, sector, cities, one sentence on what it does, official hiring address. Show a table with a link next to each fact, then add_company with dry_run: true, and add_offer after it. No official page found: say so, and add the company by name only with its offer. " + LOOK };
}

export type NewOffer = { title: string; company: string; type: "internship" | "job"; field: string; apply: string; city?: string; remote_from_morocco?: boolean; required_skills?: string[]; nice_to_have?: string[]; tasks?: string[]; years_of_experience?: number; monthly_pay_mad?: number; starts_on?: string; closes_on?: string; study_level?: string; not_a_duplicate?: boolean; is_new_company?: boolean };
const problem = (error: z.ZodError) => new AppError("invalid", error.issues.slice(0, 4).map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join(" "));
function sorted(names: readonly string[] = []) {
  const slugs = names.map((n) => toSkill(n)), bad = names.filter((_, i) => slugs[i] === null);
  if (bad.length) throw new AppError("invalid", `These can't be skills: ${bad.join(", ")}.`);
  return { known: [...new Set(slugs as string[])].filter((s) => knownSkills.has(s)), fresh: [...new Set(slugs as string[])].filter((s) => !knownSkills.has(s)) };
}
export async function createOffer(viewer: Viewer, input: NewOffer, dryRun: boolean) {
  const { db } = await reviewer(viewer), city = inMorocco(input.city ?? "", input.remote_from_morocco ?? false);
  const companies = await listCompanies(viewer), company = findCompany(input.company, companies), need = sorted(input.required_skills), extra = sorted(input.nice_to_have), tasks = sorted(input.tasks);
  const raw = { companyName: input.company, confirmedCompanyId: company?.id ?? null, title: input.title, field: input.field, engagement: input.type, city, remote: input.remote_from_morocco ?? false, inMorocco: true,
    requiredSkills: need.known, otherSkills: need.fresh, preferredSkills: extra.known, tasks: tasks.known, educationText: input.study_level ?? "", monthlyMad: input.monthly_pay_mad ?? null, minYears: input.years_of_experience ?? null,
    startsOn: input.starts_on ?? null, expiresOn: input.closes_on ?? null, applyUrl: isEmail(input.apply.trim()) ? emailLink(input.apply, `Candidature : ${input.title}`) : input.apply.trim(), share: true, different: input.not_a_duplicate ?? false };
  const parsed = OfferInput.safeParse(raw);
  if (!parsed.success) throw problem(parsed.error);
  const refusal = cantPublish({ ...parsed.data, requiredSkills: [...need.known, ...need.fresh] });
  if (refusal) throw new AppError("invalid", refusal);
  // Closed and expired ones too: the database refuses a second offer with their link, after the first half is already saved.
  const had = (await rows(db, "offer")).find((o) => sameLink(String(o.apply_url), parsed.data.applyUrl));
  if (had) return { already_listed: had.id, title: had.title, state: state("offer", had), ...(state("offer", had) !== "live" && { tip: "Nothing was added. Use reopen, or change its closes_on, to show it again." }) };
  if (!company) await settleCompany(db, { name: input.company }, input.is_new_company);
  const card = company && await one(db, "company", company.id);
  const twins = similarOffers({ ...parsed.data, id: null, companyId: company?.id ?? null }, (await listJobs(viewer)).filter((j) => !j.isFictional)).map((j) => ({ id: j.id, title: j.title, city: j.city }));
  const about = { company: company?.name ?? `${input.company} (new)`, company_logo: card?.logo ? "their logo" : "none yet: students see a pattern made from the name. add_company or change can add the logo, website and facts", ...(!city && !parsed.data.remote && { ask: "The offer names no city. Make sure it is in Morocco." }), maybe_duplicate_of: twins, ...(need.fresh.length && { new_skills: need.fresh }), ...(extra.fresh.length + tasks.fresh.length > 0 && { left_out_because_unknown: [...extra.fresh, ...tasks.fresh] }) };
  if (dryRun) return { would_publish: parsed.data, ...about };
  const { jobId, known, newCompanyId } = await addOffer(viewer, raw, { follow: false });
  if (known) throw new AppError("invalid", `You already have this offer on the site and students can't see it yet (${jobId}). Publish it with review if it waits in review_queue, or share it from your own offers.`);
  if (newCompanyId) await reviewCompany(viewer, newCompanyId, input.company);
  await reviewOffer(viewer, jobId, true, null);
  await log(viewer, "add", "offer", jobId, input.title, null, null);
  await settle(new Set([canonicalLink(parsed.data.applyUrl)]));
  return { published: jobId, page: `/opportunities/${jobId}`, company_id: company?.id ?? newCompanyId, ...about };
}
export async function createEvent(viewer: Viewer, input: Record<string, unknown>, dryRun: boolean) {
  await reviewer(viewer);
  const raw = { title: "", kind: "", organizer: "", about: "", topics: [], startsOn: "", endsOn: "", registerBy: "", place: "", city: "", country: "", url: "", logo: "", different: false, ...input }, parsed = EventInput.safeParse(raw);
  if (!parsed.success) throw problem(parsed.error);
  const twins = similarEvents({ ...parsed.data, id: null }, await listEvents(viewer)).map((e) => ({ id: e.id, title: e.title, starts: e.startsOn }));
  if (dryRun) return { would_publish: { ...parsed.data, different: undefined }, maybe_duplicate_of: twins };
  const id = await addEvent(viewer, raw);
  await reviewEvent(viewer, id, raw);
  await log(viewer, "add", "event", id, parsed.data.title, null, null);
  return { published: id, page: "/events" };
}
/** One story the team collected. It is in no count and no ranking: only a student's own experience, confirmed here, can be (UX-94). */
export async function createStory(viewer: Viewer, { not_a_duplicate, ...input }: Record<string, unknown>, dryRun: boolean) {
  const { db } = await reviewer(viewer), parsed = CollectedInput.safeParse(input);
  if (!parsed.success) throw problem(parsed.error);
  const { company: asked, agreed, ...facts } = parsed.data, { same: company, page, close } = lookFor({ name: asked }, await rows(db, "company"));
  if (!company) {
    const near = [...page.map((p) => p.row), ...close].map(name);
    throw new AppError("not-found", near.length ? `We don't have ${asked}, but we have ${near.join(", ")}. Ask the person if it is one of them.` : `We don't have ${asked}. Call check_company, add it with add_company, then send the story again.`);
  }
  const there = (await rows(db, "story")).filter((s) => s.company_id === company.id), again = there.find((s) => facts.url && sameLink(String(s.url ?? ""), facts.url));
  if (again) throw new AppError("invalid", `We already have this page about ${name(company)} (${again.id}, ${state("story", again)}). Use change or reopen.`);
  const twins = there.filter((s) => s.kind === facts.kind && plain(name(s)) === plain(facts.title)).map((s) => ({ id: s.id, name: name(s), state: state("story", s) })), missing = gapsOf(facts);
  if (dryRun) return { would_publish: { company: name(company), ...facts }, students_see: `Team story. ${sources[facts.source]}.`, missing, maybe_duplicate_of: twins, stories_we_have_there: (await storiesBy(db)).get(company.id) ?? 0 };
  if (twins.length && !not_a_duplicate) throw new AppError("invalid", `This looks like ${twins.map((t) => `${t.name} (${t.id})`).join(", ")} at ${name(company)}. Ask the person, then send not_a_duplicate: true if it is another one.`);
  const { data, error } = await db.from("collected_stories").insert({ ...facts, company_id: company.id, agreed_on: agreed && facts.source === "friend" ? today() : null, published: true }).select("id").single();
  if (error?.code === "23514" || error?.code === "23505") throw new AppError("invalid", "The database refused this story: a text is too long, or we already have its link.");
  databaseFailure(error);
  return { published: data!.id, page: `/companies/${company.id}#stories`, missing, change_id: await log(viewer, "add", "story", String(data!.id), `${name(company)}: ${facts.title}`, null, null) };
}

export async function createCompany(viewer: Viewer, { is_new_company, ...input }: Record<string, unknown>, dryRun: boolean) {
  const { db } = await reviewer(viewer);
  const auto = input.logo === "auto", raw = { name: "", website: "", careersUrl: "", sector: "", about: "", cities: [], logo: "", hires: [], country: "", applyEmail: "", linkedin: "", ...input, ...(auto && { logo: await siteLogo(input.website) }) }, parsed = CompanyInput.extend({ logo: Logo }).safeParse(raw);
  if (!parsed.success) throw problem(parsed.error);
  const companies = await listCompanies(viewer), known = findCompany(parsed.data.name, companies);
  if (!known) await settleCompany(db, parsed.data, is_new_company === true);
  if (dryRun) return { would_publish: light(parsed.data), already_known: known?.id ?? null, ...(auto && { look_at_the_logo: iconOf(ownSite(parsed.data.website)) }) };
  const { companyId, known: full } = await submitCompany(viewer, raw);
  if (full) return { already_listed: companyId, tip: "Use change to correct its facts." };
  await reviewCompany(viewer, companyId, parsed.data.name, raw);
  if (parsed.data.logo) await save(db, "company", known?.id ?? companyId, { logo: parsed.data.logo }); // the review keeps a logo only with a website or a sentence
  await log(viewer, "add", "company", known?.id ?? companyId, parsed.data.name, null, null);
  return { published: known?.id ?? companyId, page: `/companies/${known?.id ?? companyId}` };
}

// ---- Changing, closing, undoing ----

const Skills = z.array(z.string()).max(15).transform((names) => { const { known, fresh } = sorted(names); return [...known, ...fresh]; });
const Day = z.iso.date("Write dates as YYYY-MM-DD, or null.").nullable();
/** Written the way findCompany and the table read them. */
const OtherNames = z.array(z.string().transform((n) => n.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase()).refine((n) => n.length >= 2 && n.length <= 100, "Write each name in 2 to 100 letters.")).max(15).transform((names) => [...new Set(names)].toSorted());
const O = OfferInput.shape, C = CompanyInput.shape, E = EventFacts.shape;
/** What can be changed on each kind: the site's own rules for a field, then the column it lives in. */
const editable: Record<Kind, Record<string, [z.ZodType, string]>> = {
  offer: { title: [O.title, "title"], company: [z.string(), "company_id"], type: [O.engagement, "engagement"], field: [O.field, "field"], city: [z.string().trim().max(80).nullable(), "city"], remote_from_morocco: [z.boolean().transform((on) => (on ? "morocco-only" : "no")), "remote"], required_skills: [Skills, "required_skills"], nice_to_have: [Skills, "preferred_skills"], tasks: [Skills, "tasks"],
    study_level: [z.string().trim().max(300).nullable(), "education_text"], monthly_pay_mad: [O.monthlyMad, "monthly_mad"], years_of_experience: [z.number().int().min(0).max(20).nullable(), "min_years"], starts_on: [Day, "starts_on"], closes_on: [Day, "expires_on"], apply: [O.applyUrl, "apply_url"] },
  event: { title: [E.title, "title"], kind: [E.kind, "kind"], organizer: [E.organizer, "organizer"], about: [E.about, "about"], topics: [E.topics, "topics"], starts_on: [Day, "starts_on"], ends_on: [Day, "ends_on"], register_by: [Day, "register_by"], place: [E.place, "place"], city: [E.city, "city"], country: [E.country, "country"], url: [E.url, "url"] },
  company: { name: [C.name, "name"], website: [C.website, "website"], careers_url: [C.careersUrl, "careers_url"], sector: [C.sector, "sector"], about: [C.about, "about"], cities: [C.cities, "cities"], hires: [C.hires, "hires"], country: [C.country, "country"], apply_email: [C.applyEmail, "apply_email"], linkedin: [C.linkedin, "linkedin"], logo: [Logo, "logo"], other_names: [OtherNames, "other_names"] },
  story: { ...Object.fromEntries(Object.entries(storyFacts).map(([field, rule]) => [field, [rule, field]])), company: [z.string(), "company_id"] } as Record<string, [z.ZodType, string]>,
  research: { ...Object.fromEntries(Object.entries(researchFacts).map(([field, rule]) => [field, [rule, field]])), skills: [Skills, "skills"] } as Record<string, [z.ZodType, string]>,
};
export const editableFields = (kind: Kind) => Object.keys(editable[kind]);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export async function log(viewer: Viewer, action: string, kind: Kind | "feedback" | "setting", itemId: string, label: string, before: object | null, after: object | null): Promise<string> {
  const { data, error } = await importClient().from("admin_changes").insert({ user_id: viewer.userId, action, kind, item_id: itemId, label: label.slice(0, 200), before, after }).select("id").single();
  databaseFailure(error);
  return data!.id as string;
}
/** The other names of a company live in their own table. The new ones go in first: if somebody else took one in between, nothing is saved. */
async function saveNames(db: Db, id: string, names: string[]) {
  const { data, error } = await db.from("company_aliases").select("alias").eq("company_id", id);
  databaseFailure(error);
  const had = (data ?? []).map((a) => String(a.alias)), added = names.filter((n) => !had.includes(n)), gone = had.filter((n) => !names.includes(n));
  if (added.length) {
    const { error: taken } = await db.from("company_aliases").insert(added.map((alias) => ({ alias, company_id: id })));
    if (taken?.code === "23505") throw new AppError("invalid", "Nothing was saved: another company already has one of these names.");
    databaseFailure(taken);
  }
  if (gone.length) databaseFailure((await db.from("company_aliases").delete().eq("company_id", id).in("alias", gone)).error);
}
async function save(db: Db, kind: Kind, id: string, { other_names: names, ...values }: Record<string, unknown>) {
  if (names) await saveNames(db, id, names as string[]);
  if (!Object.keys(values).length) return;
  const { error } = await db.from(tables[kind]).update(values).eq("id", id);
  if (error?.code === "23514" || error?.code === "23505") throw new AppError("invalid", "The database refused this value: a length, a link or a date is wrong, or another item already has it.");
  databaseFailure(error);
}
export async function change(viewer: Viewer, kind: Kind, id: string, changes: Record<string, unknown>, dryRun: boolean, replaces: Record<string, unknown> = {}) {
  const { db } = await reviewer(viewer), row = await one(db, kind, id), auto = kind === "company" && changes.logo === "auto", before: Record<string, unknown> = {}, after: Record<string, unknown> = {};
  if ((kind === "offer" || kind === "story") && "company" in changes) {
    const to = findCompany(String(changes.company), await listCompanies(viewer));
    if (!to) throw new AppError("not-found", `No company is called ${String(changes.company).slice(0, 100)}. Use find to get its exact name, or add_company first.`);
    changes = { ...changes, company: (await one(db, "company", to.id)).id };
  }
  if (auto) changes = { ...changes, logo: await siteLogo(changes.website ?? row.website) };
  for (const [field, value] of Object.entries(changes)) {
    const rule = editable[kind][field];
    if (!rule) throw new AppError("invalid", `${field} can't be changed on ${A[kind]}. You can change: ${editableFields(kind).join(", ")}.`);
    // An empty value and null both mean "we don't know".
    const parsed = rule[0].safeParse(field === "apply" && isEmail(String(value)) ? emailLink(String(value), `Candidature : ${name(row)}`) : value ?? (rule[0].safeParse(null).success ? null : ""));
    if (!parsed.success) throw new AppError("invalid", `${field}: ${parsed.error.issues[0]?.message ?? "not valid"}`);
    if (!same(row[rule[1]], parsed.data)) { before[rule[1]] = row[rule[1]] ?? null; after[rule[1]] = parsed.data; }
  }
  if (!Object.keys(after).length) return { nothing_to_change: name(row) };
  const next = { ...row, ...after } as Record<string, unknown>;
  const refusal = kind === "offer" && ["title", "field", "required_skills", "tasks", "apply_url"].some((c) => c in after) && cantPublish({ title: next.title, field: next.field, requiredSkills: next.required_skills, tasks: next.tasks, applyUrl: next.apply_url } as Parameters<typeof cantPublish>[0]);
  if (refusal) throw new AppError("invalid", refusal);
  if (kind === "offer" && ("city" in after || "remote" in after)) { const city = inMorocco(String(next.city ?? ""), next.remote === "morocco-only") || null; if ("city" in after) after.city = city; }
  const wrong = kind === "research" ? researchProblem(next as Parameters<typeof researchProblem>[0]) : null;
  if (wrong) throw new AppError("invalid", wrong);
  const called = kind === "company" ? ["name" in after && String(after.name), ...((after.other_names ?? []) as string[])].filter((n) => !!n) : [], others = called.length ? (await listCompanies(viewer)).filter((c) => c.id !== id) : [];
  const twin = called.map((n) => findCompany(String(n), others)).find((c) => !!c);
  if (twin) throw new AppError("invalid", `Another company is already called ${twin.name} (${twin.id}). Two companies can't share a name.`);
  const lost = Object.fromEntries(Object.entries(light(before)).filter(([, value]) => !empty(value)));
  if (dryRun) return { would_change: name(row), before: light(before), after: light(after), ...(auto && { look_at_the_logo: iconOf(ownSite(next.website)) }), ...(Object.keys(lost).length > 0 && { replaces: lost }) };
  const notSeen = Object.keys(lost).filter((column) => !same(lost[column], replaces[column]));
  if (notSeen.length) throw new AppError("invalid", `Nothing was saved: this would replace ${notSeen.map((column) => `${column} (now ${JSON.stringify(lost[column]).slice(0, 120)})`).join(", ")}. Show the person both values. If they choose the new one, send the change again with replaces: the replaces of a fresh preview.`);
  if (kind === "company" && Object.keys(after).some((column) => !["logo", "name", "other_names"].includes(column))) { before.facts_checked_on = row.facts_checked_on ?? null; after.facts_checked_on = today(); }
  if (kind === "research") { before.checked_on = row.checked_on; after.checked_on = today(); }
  await save(db, kind, id, after);
  return { changed: name(row), before: light(before), after: light(after), change_id: await log(viewer, "change", kind, id, name(row), before, after) };
}
/** UX-105: a published fact about the job market in Morocco, with its page. The same page can give several facts, each with its own title. */
export async function createResearch(viewer: Viewer, input: Record<string, unknown>, dryRun: boolean) {
  const { db } = await reviewer(viewer), parsed = ResearchInput.extend({ skills: Skills }).safeParse(input);
  if (!parsed.success) throw problem(parsed.error);
  const facts = parsed.data, wrong = researchProblem(facts), there = await rows(db, "research");
  if (wrong) throw new AppError("invalid", wrong);
  const again = there.find((r) => plain(name(r)) === plain(facts.title));
  if (again) throw new AppError("invalid", `We already have this title (${again.id}, ${state("research", again)}). Use change to update its numbers, or reopen.`);
  const same_page = there.filter((r) => sameLink(String(r.url), facts.url)).map((r) => ({ id: r.id, name: name(r), state: state("research", r) }));
  if (dryRun) return { would_publish: facts, students_see_it_on: ["/market", ...(facts.cv ? ["/cv"] : [])], from_the_same_page: same_page };
  const { data, error } = await db.from("research").insert({ ...facts, checked_on: today(), published: true }).select("id").single();
  if (error?.code === "23514" || error?.code === "23505") throw new AppError("invalid", "The database refused this: a text is too long, or we already have it.");
  databaseFailure(error);
  return { published: data!.id, page: "/market#research", change_id: await log(viewer, "add", "research", String(data!.id), facts.title, null, null) };
}
/** Hides an offer or an event from everyone, or shows it again. For a company: all of its live offers. */
export async function setOpen(viewer: Viewer, kind: Kind, id: string, open: boolean, dryRun: boolean) {
  const { db } = await reviewer(viewer), row = await one(db, kind, id), shows = kind === "event" || kind === "story" || kind === "research", column = shows ? "published" : "hidden", value = shows ? open : !open;
  const targets = kind === "company" ? (await rows(db, "offer")).filter((o) => o.company_id === id && o.hidden !== value) : row[column] === value ? [] : [row];
  const word = open ? "reopen" : "close";
  if (!targets.length) return { nothing_to_change: name(row), state: state(kind, row) };
  if (dryRun) return { [`would_${word}`]: targets.map((t) => ({ id: t.id, name: name(t) })) };
  const done = [];
  for (const target of targets) {
    await save(db, kind === "company" ? "offer" : kind, target.id, { [column]: value });
    done.push({ name: name(target), change_id: await log(viewer, word, kind === "company" ? "offer" : kind, target.id, name(target), { [column]: !value }, { [column]: value }) });
  }
  return { [open ? "reopened" : "closed"]: done };
}
const Change = z.object({ id: z.uuid(), at: z.string(), action: z.string(), kind: z.enum(["offer", "event", "company", "story", "research", "feedback", "setting"]), item_id: z.string(), label: z.string(), before: z.record(z.string(), z.unknown()).nullable(), after: z.record(z.string(), z.unknown()).nullable(), undone_at: z.string().nullable() });
export async function history(viewer: Viewer, limit: number) {
  const { db } = await reviewer(viewer), { data, error } = await db.from("admin_changes").select("id,at,action,kind,item_id,label,before,after,undone_at").order("at", { ascending: false }).limit(limit);
  databaseFailure(error);
  return z.array(Change).parse(data ?? []).map((c) => ({ ...c, before: light(c.before), after: light(c.after) }));
}
/** What hides an item from students. Other pages may use a company, so it is never hidden. */
const unseen = (kind: Kind) => kind === "offer" ? { hidden: true } : kind === "event" || kind === "story" || kind === "research" ? { published: false } : null;
/** Puts back what was there. An added item is hidden, because students may already follow it. */
export async function undo(viewer: Viewer, changeId: string) {
  const { db } = await reviewer(viewer), id = z.uuid().safeParse(changeId);
  const { data, error } = id.success ? await db.from("admin_changes").select("id,at,action,kind,item_id,label,before,after,undone_at").eq("id", id.data).maybeSingle() : { data: null, error: null };
  databaseFailure(error);
  if (!data) throw new AppError("not-found", "No change has this id. Use history to get it.");
  const entry = Change.parse(data);
  if (entry.undone_at) throw new AppError("invalid", "This change was already undone.");
  if (entry.kind === "setting") databaseFailure((await db.from("settings").upsert({ name: entry.item_id, value: String(entry.before?.value ?? "on"), changed_at: new Date().toISOString() })).error);
  else if (entry.kind === "feedback") databaseFailure((await db.from("feedback").update(entry.before ?? {}).eq("id", entry.item_id)).error);
  else {
    const back = entry.action === SKIP ? {} : entry.before ?? (entry.action === "add" ? unseen(entry.kind) : null);
    if (!back) throw new AppError("invalid", "This can't be undone here. Correct a company with change, or ask the student to send a refused item again.");
    if (entry.action !== SKIP) await save(db, entry.kind, entry.item_id, back);
  }
  databaseFailure((await db.from("admin_changes").update({ undone_at: new Date().toISOString() }).eq("id", entry.id)).error);
  return { undone: entry.label, put_back: entry.action === SKIP ? "the next automatic check looks at it again" : entry.before ? light(entry.before) : "hidden from students" };
}

// ---- Review, switches, automatic check ----

const without = (item: object, ...keys: string[]) => Object.fromEntries(Object.entries(item).filter(([key]) => !keys.includes(key)));
const asKey = (o: Row): OfferKey & { row: Row } => ({ id: o.id, title: String(o.title), companyId: o.company_id as string | null, city: o.city as string | null, engagement: String(o.engagement), applyUrl: String(o.apply_url), row: o });
const asEvent = (e: Row): EventKey & { row: Row } => ({ id: e.id, title: String(e.title), startsOn: e.starts_on as string | null, endsOn: e.ends_on as string | null, url: String(e.url), row: e });
const label = ({ row }: { row: Row }) => ({ id: row.id, name: name(row) });
/** The review queue. Each item comes with what it lacks and what it may double, so nobody has to look for that by hand. */
export async function waiting(viewer: Viewer) {
  const { db } = await reviewer(viewer);
  const [offers, events, companies, stories, check, liveOffers, liveEvents, listed] = await Promise.all([listOffersToReview(viewer), listEventsToReview(viewer), listCompaniesToReview(viewer), listStoriesToReview(viewer), lastCheck(viewer), rows(db, "offer"), rows(db, "event"), rows(db, "company")]);
  const allOffers = liveOffers.map(asKey), allEvents = liveEvents.map(asEvent);
  return {
    offers: offers.map((o) => ({ ...without(o, "is_mine"), missing: [!o.city && o.remote === "no" && "city", !o.required_skills.length && "required_skills", !o.company_ready && "the company's own review first"].filter(Boolean), looks_like: similarOffers(asKey(o as unknown as Row), allOffers).map(label) })),
    events: events.map((e) => ({ ...without(e, "isMine", "logo"), missing: [!e.startsOn && "date", !e.about && "about", !e.organizer && "organizer"].filter(Boolean), looks_like: similarEvents(e, allEvents).map(label) })),
    companies: companies.map((c) => ({ ...without(c, "is_mine", "logo"), missing: missingOf(c as unknown as Row), looks_like: (({ same, page, close }) => [...(same ? [same] : []), ...page.map((p) => p.row), ...close])(lookFor(c, listed)).map((row) => label({ row })) })),
    stories: { waiting: stories.length, note: "Students' own words stay on the site. Read and decide them on the Review page." }, found_automatically_but_not_sure: check?.unsure ?? [] };
}
/** "Not for us", for openings the automatic check found: off the list now, and never proposed again until undone. */
export async function skipOpenings(viewer: Viewer, urls: string[], reason: string) {
  await reviewer(viewer);
  const gone = await settle(new Set(urls.map(canonicalLink))), found = new Set(gone.map((o) => canonicalLink(o.url))), skipped = [];
  for (const opening of gone) skipped.push({ title: opening.title, company: opening.company, change_id: await log(viewer, SKIP, "offer", canonicalLink(opening.url), `${opening.title}, ${opening.company}`, null, { reason }) });
  const unknown = urls.filter((url) => !found.has(canonicalLink(url)));
  return { skipped, ...(unknown.length && { not_on_the_list: unknown, tip: "Only openings in found_automatically_but_not_sure can be skipped. Use close for an offer students already see." }) };
}
export async function decide(viewer: Viewer, kind: Kind, id: string, approve: boolean, reason?: string) {
  const { db } = await reviewer(viewer);
  let label = reason ?? "";
  if (kind === "offer") {
    await reviewOffer(viewer, id, approve, reason);
    if (approve) label = name(await one(db, kind, id));
  } else if (kind === "event") {
    const e = (await listEventsToReview(viewer)).find((x) => x.id === id);
    if (!e) throw new AppError("not-found", "This event isn't waiting any more.");
    label = e.title;
    await reviewEvent(viewer, id, approve ? { title: e.title, kind: e.kind, organizer: e.organizer ?? "", about: e.about ?? "", topics: e.topics, startsOn: e.startsOn ?? "", endsOn: e.endsOn ?? "", registerBy: e.registerBy ?? "", place: e.place, city: e.city ?? "", country: e.country ?? "", url: e.url, logo: e.logo ?? "", different: true } : null, reason);
  } else if (kind === "story") throw new AppError("invalid", "Students' stories are read and decided on the Review page. Change or hide a collected one with change or close.");
  else {
    const c = (await listCompaniesToReview(viewer)).find((x) => x.id === id);
    if (!c) throw new AppError("not-found", "This company isn't waiting any more.");
    label = c.name;
    await reviewCompany(viewer, id, approve ? c.name : null, approve ? { name: c.name, website: c.website ?? "", careersUrl: c.careers_url ?? "", sector: c.sector ?? "", about: c.about ?? "", cities: c.cities, logo: c.logo ?? "", hires: c.hires, country: c.country ?? "", applyEmail: c.apply_email ?? "", linkedin: c.linkedin ?? "" } : undefined, reason);
  }
  return { [approve ? "published" : "refused"]: id, change_id: await log(viewer, approve ? "publish" : "refuse", kind, id, label, approve ? unseen(kind) : null, null) };
}
export async function setSetting(viewer: Viewer, setting: "ai" | "offer-check" | "demo" | "notice", value: string) {
  const { db } = await reviewer(viewer), now = await readSettings(viewer), before = setting === "notice" ? now.notice : now[setting === "offer-check" ? "offerCheck" : setting] ? "on" : "off";
  if (setting !== "notice" && !["on", "off"].includes(value)) throw new AppError("invalid", "Say on or off.");
  const next = setting === "notice" ? value.trim().slice(0, 200) : value;
  databaseFailure((await db.from("settings").upsert({ name: setting, value: next, changed_at: new Date().toISOString() })).error);
  return { setting, before, now: next, change_id: await log(viewer, "switch", "setting", setting, setting, { value: before }, { value: next }) };
}
/** Reads the employers' boards now, even if this six-hour slot was already done. */
export async function checkNow(viewer: Viewer) {
  const { db } = await reviewer(viewer), slot = new Date(Math.floor((Date.now() - Date.parse("2026-01-01T00:00:00Z")) / 21_600_000) * 21_600_000 + Date.parse("2026-01-01T00:00:00Z")).toISOString();
  databaseFailure((await db.from("offer_checks").delete().eq("slot", slot).not("finished_at", "is", null)).error);
  return await checkOffers() ?? { not_started: "A check is running right now, or the automatic check is switched off." };
}
export async function overview(viewer: Viewer) {
  const { db } = await reviewer(viewer);
  const [offers, events, companies, collected, queue, check, settings, ai, feedback] = await Promise.all([rows(db, "offer"), rows(db, "event"), rows(db, "company"), rows(db, "story"), waiting(viewer), lastCheck(viewer), readSettings(viewer), db.from("ai_usage").select("used,kind").eq("day", today()), db.from("feedback").select("id").eq("status", "new").limit(200)]);
  const count = (list: Row[], kind: Kind) => Object.fromEntries([...Map.groupBy(list, (row) => state(kind, row))].map(([s, all]) => [s, all.length]));
  return { offers: count(offers, "offer"), events: count(events, "event"), companies: { listed: companies.length, with_facts: companies.filter((c) => c.facts_checked_on).length }, collected_stories: count(collected, "story"),
    waiting_for_review: { offers: queue.offers.length, events: queue.events.length, companies: queue.companies.length, stories: queue.stories.waiting, feedback: feedback.data?.length ?? 0 }, last_automatic_check: check && { finished_at: check.finished_at, sites: check.boards, openings_read: check.found, added: check.added, closed: check.closed, no_answer_from: check.failed, not_sure: check.unsure.length },
    settings, ai_uses_today: (ai.data ?? []).reduce((sum, row) => sum + Number(row.used), 0) };
}
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
/** What the catalogue shows and what to do next. Only public offers, events and companies and the size of the queue: nothing about any student. */
export async function insights(viewer: Viewer) {
  const { db } = await reviewer(viewer);
  const [offers, events, companies, queue, check, stories] = await Promise.all([rows(db, "offer"), rows(db, "event"), rows(db, "company"), waiting(viewer), lastCheck(viewer), storiesBy(db)]);
  const live = offers.filter((o) => state("offer", o) === "live"), company = new Map(companies.map((c) => [c.id, c])), now = today();
  const read = live.map(asOffer);
  const top = (list: Row[], by: (row: Row) => unknown, limit = 8) => [...Map.groupBy(list, (row) => String(by(row) || "not said"))].map(([label, all]) => ({ label, offers: all.length })).toSorted((a, b) => b.offers - a.offers || a.label.localeCompare(b.label)).slice(0, limit);
  const some = (list: Row[]) => ({ count: list.length, first: list.slice(0, 8).map((row) => ({ id: row.id, name: name(row) })) });
  const hiring = [...new Set(live.map((o) => String(o.company_id)))].flatMap((id) => company.get(id) ?? []);
  const closing = live.filter((o) => o.expires_on && String(o.expires_on) <= inDays(7)), old = live.filter((o) => String(o.last_checked_at ?? "").slice(0, 10) < inDays(-14)), noSkills = live.filter((o) => !(o.required_skills as string[] | null)?.length);
  const noFacts = hiring.filter((c) => !c.facts_checked_on), noLogo = hiring.filter((c) => !c.logo && !logoOf(c.id)), noLinkedin = hiring.filter((c) => !c.linkedin), noStory = hiring.filter((c) => !stories.has(c.id));
  const coming = events.filter((e) => e.published && String(e.ends_on ?? e.starts_on ?? "9999") >= now), register = coming.filter((e) => e.register_by && String(e.register_by) >= now && String(e.register_by) <= inDays(14));
  const waits = queue.offers.length + queue.events.length + queue.companies.length + queue.stories.waiting;
  const next = [
    waits > 0 && { do: `Review ${waits} waiting`, why: "Students sent these and nobody else sees them yet", tool: "review_queue" },
    check && check.failed.length > 0 && { do: `Look at ${check.failed.length} job sites that didn't answer`, why: `The last check got nothing from ${check.failed.slice(0, 5).join(", ")}`, tool: "check_offers_now" },
    old.length > 0 && { do: `Check ${old.length} offers again`, why: "Nobody confirmed for 14 days that they are still open", tool: "check_offers_now, then cleanup" },
    closing.length > 0 && { do: `Tell students about ${closing.length} offers closing within 7 days`, why: "After that day they leave the list", tool: "set_switch (notice)" },
    noSkills.length > 0 && { do: `Add skills to ${noSkills.length} offers`, why: "Without skills an offer can't be matched well to a student", tool: "change" },
    noFacts.length > 0 && { do: `Add facts to ${noFacts.length} companies that are hiring`, why: "Their page says little about them", tool: "incomplete_companies, then change" },
    noLogo.length > 0 && { do: `Add a logo to ${noLogo.length} companies that are hiring`, why: "Students see a drawn pattern", tool: "change with logo: auto" },
    noLinkedin.length > 0 && { do: `Add the LinkedIn page of ${noLinkedin.length} companies that are hiring`, why: "Students look there for people they know", tool: "incomplete_companies, then change" },
    noStory.length > 0 && { do: `Look for stories about ${noStory.length} companies that are hiring`, why: "Students can't read yet how others got in there", tool: "story_gaps, then add_story" },
    coming.length < 3 && { do: "Add events", why: `Only ${coming.length} coming up`, tool: "add_event" },
  ].filter((step) => !!step);
  return { today: now, live_offers: live.length, by_type: top(live, (o) => o.engagement), by_field: top(live, (o) => o.field), by_city: top(live, (o) => o.city || (o.remote !== "no" && "remote")), by_company: top(live, (o) => company.get(String(o.company_id))?.name),
    skills_asked_most: asks(read).slice(0, 12), skills_rising: rising(read, now),
    // By the day the employer posted it, closed ones too.
    posted_per_week: Array.from({ length: 8 }, (_, i) => ({ from: inDays(-7 * (8 - i) + 1), offers: offers.filter((o) => String(o.posted_on ?? "") >= inDays(-7 * (8 - i) + 1) && String(o.posted_on ?? "") <= inDays(-7 * (7 - i))).length })),
    // The saved days of the Job market page, against the live offers now.
    changes: Object.fromEntries(await Promise.all((["day", "week", "month"] as const).map(async (by) => { const then = await marketOn(db, daysBefore(now, periods[by].days)); return [by, then.day ? { compared_with: then.day, ...Object.fromEntries((["all", "skill", "field", "city"] as const).map((kind) => [kind, moves(countMarket(read), then.counts, kind).slice(0, 6)])) } : `no saved day yet, the first one is ${then.since ?? "after the next check"}`]; }))),
    closing_in_7_days: some(closing), not_checked_for_14_days: some(old), offers_without_skills: some(noSkills), hiring_companies_without_facts: some(noFacts), hiring_companies_without_logo: some(noLogo), hiring_companies_without_linkedin: some(noLinkedin), hiring_companies_without_a_story: some(noStory),
    events_coming: some(coming), events_registration_ends_in_14_days: some(register), waiting_for_review: waits, next_steps: next, not_included: "Nothing about students: no visits, profiles, applications or CVs." };
}
