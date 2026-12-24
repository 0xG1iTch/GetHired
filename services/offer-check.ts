// Owner: Aymane. Keeps Live offers in step with employers' own job boards, 4 times a day, with nobody at the keyboard.
// Fixed rules decide, never the AI. Sure: published. Not sure: listed on the Review page. Gone from its board: closed (SRC-26, SRC-37).
import { z } from "zod";
import { Job, type Viewer } from "@/lib/contracts";
import { askedFor, asksForIntern, studyCondition, word, yearsAsked } from "@/lib/listing";
import { isOffice } from "@/lib/offers";
import { roleOfTitle, roles, type Role } from "@/lib/roles";
import { skillsIn, skillsShownBy } from "@/lib/skills";
import { boards, get, readBoard, readText, type Board, type Get, type Opening } from "@/sources/boards";
import { canStoreJob } from "@/sources/policy";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { columnMap, parsePolicies } from "./jobs";

const SOURCE = "employer-careers";
const HOUR = 3_600_000;
export type Unsure = { title: string; company: string; url: string; why: string };
export type Verdict = { publish: Job } | { unsure: string } | { skip: string };

const junior = word("junior|d[ée]butant\\p{L}*|jeunes? dipl[ôo]m\\p{L}*|graduate|entry[- ]level|trainee");
const senior = word("s[ée]nior|sr|(tech ?)?lead(er)?|manager|director|directeur|directrice|head|principal|expert\\p{L}*|architecte?|chef\\p{L}*|responsable|n[23]|confirm[ée]\\p{L}*|exp[ée]riment[ée]\\p{L}*|experienced|vp");
const intern = word("stages?|stagiaires?|pfe|pfa|interns?|internships?|alternance|alternant\\p{L}*");
const business = word("sales|commercial\\p{L}*|strat[ée]g\\p{L}*|product (owner|manager)|pmo|conformit[ée]|compliance|correspondante?|pilotage|pilote|change management|recrut\\p{L}*|recruit\\p{L}*|talent|rh|hr|marketing|achet\\p{L}*|achats?|comptab\\p{L}*|juridique|legal|auditeu\\p{L}*");
const software = word("software|logiciel\\p{L}*|d[ée]velopp\\p{L}*|developer|programm\\p{L}*");
/** Some boards file an internship as a permanent job, so the text is read too. */
const isInternship = (opening: Opening, text: string) => intern.test(`${opening.title} ${opening.type}`) || asksForIntern(text);
// Words many listings use without meaning the skill. On their own they don't make a tech role.
const weak: ReadonlySet<string> = new Set(["api-endpoints", "networking", "monitoring", "deployment", "automation", "testing", "electronics"]);
const suites: ReadonlySet<string> = new Set(["erp", "sap", "salesforce", "odoo", "servicenow"]);
const own = (role: Role) => [...role.coreSkills, ...role.tasks, ...role.further];
/** "Développeur" alone names no role, so the skills decide between the software ones. Null below two shared skills. */
function softwareRole(skills: readonly string[]): Role | null {
  const shared = (role: Role) => own(role).filter((skill) => skills.includes(skill)).length;
  const best = roles.filter((role) => ["backend", "fullstack", "frontend", "systems", "mobile"].includes(role.id)).toSorted((a, b) => shared(b) - shared(a))[0];
  return shared(best) >= 2 ? best : null;
}
const tidy = (title: string) => title.replace(/\s*[-–|(/]*\s*\(?\b([hfm]\/[hfm](\/[xd])?)\b\)?\s*/gi, " ").replace(/\s+/g, " ").replace(/^[\s\-–|:]+|[\s\-–|:]+$/g, "").slice(0, 140);

/** What the title alone can settle, so most openings never need a second request. */
export function wanted(opening: Opening): boolean {
  if (opening.inMorocco === false || (senior.test(opening.title) && !junior.test(opening.title))) return false;
  if (intern.test(`${opening.title} ${opening.type}`)) return true;
  return !business.test(opening.title) && (roleOfTitle(opening.title) !== null || software.test(opening.title));
}
export function judge(board: Board, opening: Opening, text: string, now: Date): Verdict {
  const isIntern = isInternship(opening, text), asked = yearsAsked(text);
  if (!isIntern && asked !== null && asked >= 3) return { skip: `asks for ${asked} years of experience` };
  const { needed, bonus } = askedFor(text), skills = skillsIn(`${opening.title}\n${needed}\n${bonus}`); // not what the company says about itself
  const role = roleOfTitle(opening.title) ?? (software.test(opening.title) ? softwareRole(skills) : null);
  // SAP or Salesforce is the job itself for a business software role, and an office tool for the others.
  const technical = skills.filter((skill) => role?.id === "business-apps" && suites.has(skill) || !weak.has(skill) && !isOffice(skill));
  if ((!role && technical.length < 2) || (business.test(opening.title) && technical.length < 3)) return { skip: "not a tech role" };
  if (!role) return { unsure: "The title doesn't say which tech role it is." };
  if (opening.inMorocco === null) return { unsure: "The board doesn't say where the work is." };
  if (!technical.length) return { unsure: "It names no technical skill we know." };
  if (!skillsIn(opening.title).some((skill) => technical.includes(skill)) && !skills.flatMap(skillsShownBy).some((skill) => role.coreSkills.includes(skill))) return { unsure: "The skills it names don't fit its title." };
  const must = new Set(skillsIn(`${opening.title}\n${needed}`)), preferred = skillsIn(bonus).filter((skill) => !must.has(skill)).slice(0, 8);
  return { publish: Job.parse({ id: `${board.companyId}-${opening.id}`, sourceId: SOURCE, companyId: board.companyId, title: tidy(opening.title), field: role.field, engagement: isIntern ? "internship" : "job",
    country: "MA", city: opening.city, remote: "no", requiredSkills: skills.filter((skill) => !preferred.includes(skill)).slice(0, 12), preferredSkills: preferred, tasks: [],
    educationText: studyCondition(text) || null, monthlyMad: null, minYears: isIntern ? null : asked, startsOn: null, postedOn: opening.postedOn, expiresOn: null, lastCheckedAt: now.toISOString(), applyUrl: opening.url, isFictional: false }) };
}

export type Stored = { id: string; companyId: string; title: string; city: string | null; lastCheckedAt: string; expiresOn: string | null };
type Read = { board: Board; openings: Opening[]; verdicts: Map<string, Verdict> };
const same = (o: { companyId: string; title: string; city: string | null }) => [o.companyId, o.title, o.city ?? ""].join("|").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9|]+/g, " ");
/** Pure: what to add, keep and close. An offer we already have keeps the facts a person checked. A board that failed closes nothing. */
export function planChanges(stored: readonly Stored[], reads: readonly Read[], names: ReadonlyMap<string, string>, now: Date) {
  const today = now.toISOString().slice(0, 10), have = new Set(stored.map((o) => o.id));
  const open = new Set(stored.filter((o) => !o.expiresOn || o.expiresOn >= today).map(same));
  const add: Job[] = [], seen: string[] = [], reopen: string[] = [], close: string[] = [], unsure: Unsure[] = [];
  for (const { board, openings, verdicts } of reads) {
    const listed = new Set(openings.map((o) => `${board.companyId}-${o.id}`));
    for (const offer of stored.filter((o) => o.companyId === board.companyId && /-\d{6,}$/.test(o.id))) {
      if (listed.has(offer.id)) { seen.push(offer.id); if (offer.expiresOn && offer.expiresOn < today) reopen.push(offer.id); }
      // Missing twice in a row, so one odd answer never closes an offer.
      else if (now.getTime() - Date.parse(offer.lastCheckedAt) > 11 * HOUR && (!offer.expiresOn || offer.expiresOn >= today)) close.push(offer.id);
    }
    for (const opening of openings.toSorted((a, b) => b.postedOn.localeCompare(a.postedOn))) {
      const verdict = verdicts.get(opening.id);
      if (!verdict || have.has(`${board.companyId}-${opening.id}`)) continue;
      if ("unsure" in verdict) unsure.push({ title: tidy(opening.title), company: names.get(board.companyId) ?? board.companyId, url: opening.url, why: verdict.unsure });
      else if ("publish" in verdict && !open.has(same(verdict.publish))) { open.add(same(verdict.publish)); add.push(verdict.publish); } // the same role twice in one city is one offer
    }
  }
  return { add, seen, reopen, close, unsure: unsure.slice(0, 30) };
}

async function inTurn<T, R>(items: readonly T[], size: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...await Promise.all(items.slice(i, i + size).map(work)));
  return out;
}
/** Reads one board. New openings that may fit are opened; one page that fails is simply tried again next time. */
export async function examine(board: Board, have: ReadonlySet<string>, now: Date, read: Get = get): Promise<Read> {
  const openings = await readBoard(board, read), verdicts = new Map<string, Verdict>();
  const fresh = openings.filter((o) => wanted(o) && !have.has(`${board.companyId}-${o.id}`));
  await inTurn(fresh, 6, async (opening) => {
    try { verdicts.set(opening.id, judge(board, opening, await readText(board, opening, read), now)); } catch { /* next check */ }
  });
  return { board, openings, verdicts };
}

const chunks = <T,>(all: T[], size = 100) => Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));
export type OfferCheck = { boards: number; found: number; added: number; closed: number; failed: string[] };
/** Null when this six-hour slot was already checked. Takes no input, so anyone may ask for it and nothing more can happen. */
export async function checkOffers(now = new Date()): Promise<OfferCheck | null> {
  const admin = importClient(), started = await admin.rpc("start_offer_check");
  databaseFailure(started.error);
  if (!started.data) return null;
  const [rows, sources, companies] = await Promise.all([
    admin.from("jobs").select("external_id,company_id,title,city,last_checked_at,expires_on").eq("source_id", SOURCE).limit(1000),
    admin.from("sources").select("*").eq("id", SOURCE), admin.from("companies").select("id,name").in("id", boards.map((b) => b.companyId))]);
  for (const { error } of [rows, sources, companies]) databaseFailure(error);
  const stored: Stored[] = (rows.data ?? []).map((r) => ({ id: r.external_id, companyId: r.company_id, title: r.title, city: r.city, lastCheckedAt: r.last_checked_at, expiresOn: r.expires_on }));
  const names = new Map((companies.data ?? []).map((c) => [c.id as string, c.name as string])), policies = new Map(parsePolicies(sources.data ?? []).map((p) => [p.id, p]));
  const have = new Set(stored.map((o) => o.id)), known = boards.filter((b) => names.has(b.companyId));
  const results = await Promise.allSettled(known.map((board) => examine(board, have, now)));
  const reads = results.flatMap((r) => r.status === "fulfilled" ? [r.value] : []), failed = known.filter((_, i) => results[i].status === "rejected").map((b) => names.get(b.companyId)!);
  const plan = planChanges(stored, reads, names, now), today = now.toISOString().slice(0, 10), yesterday = new Date(now.getTime() - 24 * HOUR).toISOString().slice(0, 10);
  const add = plan.add.flatMap((job) => { const decision = canStoreJob(job, policies, { today }); return decision.ok ? [decision.job] : []; }); // the source policy has the last word
  const jobs = () => admin.from("jobs");
  for (const ids of chunks(plan.seen)) databaseFailure((await jobs().update({ last_checked_at: now.toISOString() }).eq("source_id", SOURCE).in("external_id", ids)).error);
  for (const ids of chunks(plan.reopen)) databaseFailure((await jobs().update({ expires_on: null }).eq("source_id", SOURCE).in("external_id", ids)).error);
  for (const ids of chunks(plan.close)) databaseFailure((await jobs().update({ expires_on: yesterday }).eq("source_id", SOURCE).in("external_id", ids)).error);
  if (add.length) databaseFailure((await jobs().upsert(add.map((job) => {
    const row: Record<string, unknown> = { ...job, external_id: job.id }; delete row.id;
    for (const [key, column] of Object.entries(columnMap)) { row[column] = row[key]; delete row[key]; }
    return row;
  }), { onConflict: "source_id,external_id", ignoreDuplicates: true })).error);
  const check = { boards: known.length, found: reads.reduce((sum, r) => sum + r.openings.length, 0), added: add.length, closed: plan.close.length, failed };
  databaseFailure((await admin.from("offer_checks").update({ ...check, unsure: plan.unsure, finished_at: new Date().toISOString() }).eq("slot", started.data)).error);
  return check;
}
/** Worth an alert: nothing found at all, or more than a third of the boards silent. */
export const checkFailed = (check: OfferCheck) => !check.found || check.failed.length * 3 > check.boards;

const Last = z.object({ finished_at: z.string(), boards: z.number(), found: z.number(), added: z.number(), closed: z.number(), failed: z.array(z.string()),
  unsure: z.array(z.object({ title: z.string(), company: z.string(), url: z.url({ protocol: /^https$/ }), why: z.string() })) });
export type LastCheck = z.infer<typeof Last>;
export async function lastCheck(viewer: Viewer): Promise<LastCheck | null> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("offer_checks").select("finished_at,boards,found,added,closed,failed,unsure").not("finished_at", "is", null).order("slot", { ascending: false }).limit(1).maybeSingle();
  databaseFailure(error);
  return data ? Last.parse(data) : null;
}
