// UX-95: counts one use. The student's request ends here: only counters are saved, never who, and never the words they typed.
import { z } from "zod";
import { cityIn, findCity } from "@/lib/cities";
import { Field, type Company, type Viewer } from "@/lib/contracts";
import { eventKinds } from "@/lib/events";
import { findCompany } from "@/lib/experience";
import { OWN_SOURCE, sectors } from "@/lib/offers";
import { rolesNamed } from "@/lib/roles";
import { skillsIn } from "@/lib/skills";
import { actions, pageOf, type Action } from "@/lib/usage";
import { listCompanies } from "./companies";
import { importClient } from "./identity/admin";

export const Use = z.union([
  z.strictObject({ path: z.string().max(200), query: z.string().max(400), first: z.tuple([z.boolean(), z.boolean(), z.boolean()]) }), // first today: any page, this kind of page, this exact page
  z.strictObject({ action: z.enum(Object.keys(actions) as [Action, ...Action[]]), first: z.boolean() }),
]);
type Item = { kind: string; what: string; first: boolean };

/** A search as the skills, roles, cities and companies we know. The rest is "other": it may hold somebody's name. */
export function searched(q: string, companies: Company[]): string[] {
  const city = cityIn(q), company = findCompany(q, companies);
  const known = [...skillsIn(q).map((s) => `skill: ${s}`), ...rolesNamed(q).map((r) => `role: ${r.title}`), ...(city ? [`city: ${city}`] : []), ...(company && !company.isFictional ? [`company: ${company.name}`] : [])];
  return known.length ? [...new Set(known)].slice(0, 5) : ["other"];
}
function filters(page: string, query: URLSearchParams): string[] {
  const one = (name: string, ok: (v: string) => unknown) => query.getAll(name).slice(0, 5).filter((v) => ok(v)).map((v) => `${name}: ${name === "city" ? findCity(v) : v}`);
  if (page === "/companies") return [...one("sector", (v) => (sectors as readonly string[]).includes(v)), ...one("city", findCity)];
  if (page === "/stories") return [...one("field", (v) => Field.safeParse(v).success), ...one("kind", (v) => ["work", "application"].includes(v))];
  if (page === "/events") return one("kind", (v) => v in eventKinds).map((v) => `event ${v}`);
  return page === "/opportunities" ? one("scope", (v) => ["42", "mine", "demo"].includes(v)) : [];
}

// What each account did today, only in this server's memory: a script that says "first time" 500 times adds one person, and 50 uses at most.
// shortcut: each running server counts alone, move it to the database if these numbers ever decide more than what we build next.
const done = { day: "", times: new Map<string, number>() };
function fair(userId: string, items: Item[]): Item[] {
  const day = new Date().toDateString();
  if (done.day !== day) { done.day = day; done.times.clear(); }
  return items.flatMap((i) => { const key = `${userId} ${i.kind} ${i.what}`, n = done.times.get(key) ?? 0; done.times.set(key, n + 1); return n < 50 ? [{ ...i, first: i.first && n === 0 }] : []; });
}

export async function recordUse(viewer: Viewer, raw: unknown): Promise<void> {
  const use = Use.safeParse(raw);
  if (!use.success || viewer.isReviewer) return; // our own visits would say what we do, not what students do
  const db = importClient(), items: Item[] = [];
  if ("action" in use.data) items.push({ kind: "action", what: use.data.action, first: use.data.first });
  else {
    const { path, query: text, first: [today, kind, exact] } = use.data, page = pageOf(path);
    if (!page) return;
    items.push({ kind: "visit", what: "any page", first: today }, { kind: "page", what: page, first: kind });
    const id = page === "/companies/*" || page === "/opportunities/*" ? path.split("/")[2] : "";
    // Only what every student can open: never a private offer, a 42 offer, an unconfirmed company or the demo.
    if (id && page === "/companies/*" && (await db.from("companies").select("id").eq("id", id).eq("reviewed", true).eq("is_fictional", false).maybeSingle()).data) items.push({ kind: "company", what: id, first: exact });
    if (id && page === "/opportunities/*" && (await db.from("jobs").select("id,sources!inner(scope)").eq("id", id).eq("hidden", false).eq("is_fictional", false).neq("source_id", OWN_SOURCE).neq("sources.scope", "42").maybeSingle()).data) items.push({ kind: "offer", what: id, first: exact });
    const query = new URLSearchParams(text), q = query.get("q")?.trim();
    if (q && ["/companies", "/opportunities"].includes(page)) for (const what of searched(q, await listCompanies(viewer))) items.push({ kind: "search", what, first: exact });
    for (const what of filters(page, query)) items.push({ kind: "filter", what, first: exact });
  }
  const counted = fair(viewer.userId, [...new Map(items.map((i) => [`${i.kind} ${i.what}`, i])).values()]);
  if (!counted.length) return;
  const { error } = await db.rpc("count_use", { items: counted });
  if (error) console.error("a use wasn't counted", error.code); // never worth an error on somebody's screen
}
