// The admin MCP: who gets in, what a preview does, and that every change is logged and can be undone.
import { readFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { beforeEach, expect, test, vi } from "vitest";
import { viewer as student } from "@/fixtures/demo";

const viewer = { ...student, isReviewer: true };
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
const writes: [string, string, Row | null][] = [];
/** A tiny in-memory stand-in for the query builder. */
function table(name: string) {
  let keep: ((row: Row) => boolean)[] = [], mode: "read" | "update" | "delete" = "read", values: Row = {}, single = false;
  const run = () => {
    if (name === "companies" && db.company_aliases) for (const c of db.companies) c.company_aliases = db.company_aliases.filter((a) => a.company_id === c.id).map(({ alias }) => ({ alias })); // the join
    const found = (db[name] ??= []).filter((row) => keep.every((f) => f(row)));
    if (mode === "update") { found.forEach((row) => Object.assign(row, values)); writes.push(["update", name, values]); }
    if (mode === "delete") { db[name] = db[name].filter((row) => !found.includes(row)); writes.push(["delete", name, null]); }
    return { data: single ? found[0] ?? null : structuredClone(found), error: null, count: found.length };
  };
  const q: Record<string, unknown> = { then: (done: (v: unknown) => unknown) => Promise.resolve(run()).then(done) };
  for (const same of ["select", "limit", "order", "range", "gte", "lte"]) q[same] = () => q;
  q.eq = (c: string, v: unknown) => { keep = [...keep, (r) => r[c] === v]; return q; };
  q.neq = (c: string, v: unknown) => { keep = [...keep, (r) => r[c] !== v]; return q; };
  q.in = (c: string, v: unknown[]) => { keep = [...keep, (r) => v.includes(r[c])]; return q; };
  q.is = q.eq;
  q.not = () => q;
  q.maybeSingle = q.single = () => { single = true; return q; };
  q.update = (v: Row) => { mode = "update"; values = v; return q; };
  q.delete = () => { mode = "delete"; return q; };
  q.upsert = async (v: Row) => { db[name] = [...(db[name] ?? []).filter((r) => r.name !== v.name), v]; writes.push(["upsert", name, v]); return { error: null }; };
  q.insert = (v: Row | Row[]) => {
    if (Array.isArray(v)) { const taken = v.some((x) => (db[name] ??= []).some((r) => r.alias === x.alias)); if (!taken) { db[name].push(...v); writes.push(["insert", name, v[0]]); } return Promise.resolve({ error: taken ? { code: "23505" } : null }); }
     const row = { id: crypto.randomUUID(), at: "2026-12-24T00:00:00Z", undone_at: null, ...v }; (db[name] ??= []).push(row); writes.push(["insert", name, row]); keep = [(r) => r === row]; return q; };
  return q;
}
const { sessionOf } = vi.hoisted(() => ({ sessionOf: vi.fn() }));
vi.mock("@/services/identity/client", async (original) => ({ ...(await original<typeof import("@/services/identity/client")>()), sessionOf }));
vi.mock("@/services/identity/admin", () => ({ importClient: () => ({ from: table, rpc: (name: string) => { const made = Promise.resolve({ data: db[`rpc ${name}`] ?? "this-slot", error: null }), q = Object.assign(made, { order: () => q, range: () => made }); return q; } }) }));
vi.mock("@/app/auth/response", () => ({ appOrigin: () => "https://gethired.example" }));
vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ APP_URL: "https://gethired.example", SUPABASE_URL: "https://project.supabase.example", SUPABASE_PUBLISHABLE_KEY: "x" }) }));
import { GET as metadata } from "@/app/.well-known/oauth-protected-resource/[[...path]]/route";
import { POST } from "@/app/mcp/route";

const offer = { id: "00000000-0000-4000-8000-0000000000a1", source_id: "employer-careers", is_fictional: false, hidden: false, title: "Backend intern", company_id: "acme", field: "backend", engagement: "internship", city: "Rabat", remote: "no", required_skills: ["sql"], preferred_skills: [], tasks: [], monthly_mad: null, min_years: null, expires_on: null, posted_on: "2026-12-20", apply_url: "https://acme.example/1" };
beforeEach(() => {
  writes.length = 0; for (const name of Object.keys(db)) delete db[name];
  Object.assign(db, { reviewers: [{ user_id: viewer.userId }], jobs: [structuredClone(offer), { ...offer, id: "00000000-0000-4000-8000-0000000000a2", source_id: "my-offers", title: "Private to a student" }], companies: [{ id: "acme", name: "Acme", reviewed: true, is_fictional: false, cities: [] }, { id: "typed", name: "Typed by a student", reviewed: false, is_fictional: false }] });
  sessionOf.mockImplementation(async (token: string) => token.startsWith("good") ? { client: { from: (name: string) => name === "companies" ? (table(name).eq as (c: string, v: unknown) => unknown)("reviewed", true) : table(name), rpc: async (name: string) => ({ data: db[name] ?? [], error: null }) }, user: { id: viewer.userId } } : null);
});
const call = (body: object, token = "good-token-of-a-reviewer") => POST(new Request("https://gethired.example/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18", ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...body }) }));
async function result(response: Response) {
  const text = await response.text(), json = text.startsWith("{") ? text : text.split("\n").find((line) => line.startsWith("data: "))!.slice(6);
  return JSON.parse(json).result;
}
async function tool(name: string, args: object = {}) {
  const r = await result(await call({ method: "tools/call", params: { name, arguments: args } })), text = r.content[0].text as string;
  return r.isError ? { error: text } : JSON.parse(text).data;
}

test("without a good token nobody gets in, and the answer says where to sign in", async () => {
  for (const token of ["", "bad-token-of-somebody", "x"]) {
    const response = await call({ method: "tools/list" }, token);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe('Bearer resource_metadata="https://gethired.example/.well-known/oauth-protected-resource/mcp"');
  }
  expect(await metadata().json()).toMatchObject({ resource: "https://gethired.example/mcp", authorization_servers: ["https://project.supabase.example/auth/v1"] });
});
test("a student with a good token is refused, also when they stop being a reviewer between two calls", async () => {
  db.reviewers = [];
  expect((await call({ method: "tools/list" })).status).toBe(403);
});
test("an assistant sees every tool, with reading and writing told apart", async () => {
  const { tools } = await result(await call({ method: "tools/list" })) as { tools: { name: string; annotations: { readOnlyHint: boolean }; inputSchema: { properties?: object } }[] };
  expect(tools.map((t) => t.name).sort()).toEqual(["add_company", "add_event", "add_offer", "add_research", "add_story", "answer_feedback", "change", "check_company", "check_offers_now", "cleanup", "close", "feedback", "find", "get", "history", "incomplete_companies", "insights", "overview", "read_text", "reopen", "review", "review_queue", "set_switch", "skip_openings", "story_gaps", "undo", "usage"]);
  expect(tools.filter((t) => t.annotations.readOnlyHint).map((t) => t.name).sort()).toEqual(["check_company", "cleanup", "feedback", "find", "get", "history", "incomplete_companies", "insights", "overview", "read_text", "review_queue", "story_gaps", "usage"]);
  for (const t of tools.filter((x) => /^(add_|change|close|reopen)/.test(x.name))) expect(t.inputSchema.properties, t.name).toHaveProperty("dry_run");
});
test("a student's private offer and an unconfirmed company are never found", async () => {
  expect((await tool("find", { kind: "offer" })).items).toEqual([expect.objectContaining({ name: "Backend intern", company: "Acme", state: "live" })]);
  expect(await tool("get", { kind: "offer", id: "00000000-0000-4000-8000-0000000000a2" })).toEqual({ error: expect.stringContaining("No offer has this id") });
  expect((await tool("find", { kind: "company", text: "typed" })).total).toBe(0);
  expect((await tool("find", { kind: "offer", text: "acme sql" })).total).toBe(1);
});
test("companies: what is missing is listed, an empty fact is filled at once, and no two companies share a name or a website", async () => {
  Object.assign(db.companies[0], { website: "https://www.acme.example", company_aliases: [] });
  db.companies.push({ id: "beta", name: "Beta", reviewed: true, is_fictional: false, cities: [], company_aliases: [] });
  db.companies.forEach((c) => { c.company_aliases = []; });
  const list = await tool("incomplete_companies");
  expect(list).toMatchObject({ total: 2, companies: [{ id: "acme", live_offers: 1 }, { id: "beta", live_offers: 0, website: null }] });
  expect(list.companies[0].missing).toEqual(["careers_url", "linkedin", "sector", "about", "cities", "hires", "logo"]);
  expect(await tool("change", { kind: "company", id: "acme", changes: { sector: "Software" } })).toMatchObject({ changed: "Acme" });
  expect(db.companies[0]).toMatchObject({ sector: "Software", facts_checked_on: new Date().toISOString().slice(0, 10) });
  expect(await tool("get", { kind: "company", id: "acme" })).toMatchObject({ live_offers: 1, stack_from_live_offers: [{ skill: "sql", offers: 1 }], missing: ["careers_url", "linkedin", "about", "cities", "hires", "logo"] });
  expect(await tool("change", { kind: "company", id: "beta", changes: { name: "ACME" }, replaces: { name: "Beta" } })).toEqual({ error: expect.stringContaining("already called Acme") });
  expect(await tool("add_company", { name: "Zeta Labs", website: "https://acme.example/fr", dry_run: true })).toEqual({ error: expect.stringContaining("already has the website") });
});
const known = () => { // what the check compares with
  Object.assign(db, { companies: [{ id: "zenith", name: "Zénith", website: "https://www.zenith.example/fr", linkedin: "https://www.linkedin.com/company/zenith", sector: "Software" }, { id: "blue-atlas", name: "Blue Atlas SARL" }, { id: "orbitech", name: "Orbitech" }].map((c) => ({ ...c, reviewed: true, refused: false, is_fictional: false, cities: [] })),
    company_aliases: [{ alias: "old zenith name", company_id: "zenith" }], jobs: [] });
  db.companies.push({ id: "typed", name: "Typed by a student", reviewed: false, refused: false, is_fictional: false }, { id: "no", name: "Fake Jobs", reviewed: false, refused: true, is_fictional: false, company_submissions: [{ reason: "It isn't a company", user_id: "the-student" }] });
};
test("check_company tells apart a known company, another name, a shared page, a close name, a refused one and a new one", async () => {
  known();
  const check = (name: string, more: object = {}) => tool("check_company", { name, ...more }), ids = (r: { companies: Row[] }) => r.companies.map((c) => c.id);
  expect(await check(" zénith ", { website: "zenith.example" })).toMatchObject({ answer: "known", companies: [{ id: "zenith", missing: ["careers_url", "about", "cities", "hires", "logo"] }], next: expect.stringContaining("Use the name Zénith") });
  expect(await check("Zénith", { website: "https://zenith-hotels.example" })).toMatchObject({ answer: "known", conflict: expect.stringContaining("we have zenith.example, you gave zenith-hotels.example") });
  expect(await check("Old Zenith Name")).toMatchObject({ answer: "known under another name", companies: [{ id: "zenith", other_names: ["old zenith name"] }] });
  for (const page of [{ website: "https://zenith.example/careers" }, { linkedin: "ma.linkedin.com/company/Zenith/jobs?trk=x" }]) expect(await check("Moonlight", page)).toMatchObject({ answer: "same website or LinkedIn page, different name", companies: [{ id: "zenith" }], next: expect.stringContaining("other_names") });
  // Accents, legal words, a longer or shorter name, and a slip of the finger.
  for (const [name, id] of [["Zenith", "zenith"], ["Groupe Zenith Maroc SA", "zenith"], ["Atlas Blue Atlas", "blue-atlas"], ["Blue Atlas Technologies", "blue-atlas"], ["Orbitch", "orbitech"], ["Orbitech Rabat", "orbitech"]]) { const r = await check(name); expect([r.answer, ids(r)], name).toEqual(["similar names", [id]]); }
  expect(await check("Fake Jobs SARL")).toMatchObject({ answer: "refused earlier", say: expect.stringContaining("It isn't a company") });
  for (const name of ["Typed by a student", "Green Valley", "Atlas Copco"]) expect(await check(name), name).toMatchObject({ answer: "new", companies: [], next: expect.stringContaining("add_company") });
  expect(await check("Moonlight", { linkedin: "https://www.linkedin.com/in/somebody" })).toEqual({ error: expect.stringContaining("never one person's profile") });
  expect(JSON.stringify([await check("Fake Jobs"), await check("Typed by a student")])).not.toContain("the-student");
  expect(writes).toEqual([]);
});
test("no company is created next to one it looks like, until the person says it is another one", async () => {
  known();
  const post = { title: "Backend developer intern", type: "internship", field: "backend", required_skills: ["SQL"], apply: "https://jobs.example/1", city: "Rabat", dry_run: true };
  for (const [company, found] of [["Zenith Maroc", "Zénith"], ["Orbitch", "Orbitech"], ["Fake Jobs", "refused Fake Jobs before"]]) {
    // Without dry_run too: a refusal comes before anything is saved.
    for (const dry_run of [true, false]) { expect(await tool("add_offer", { ...post, company, dry_run }), company).toEqual({ error: expect.stringContaining(found) }); expect(await tool("add_company", { name: company, dry_run }), company).toEqual({ error: expect.stringContaining("is_new_company: true") }); }
    expect(await tool("add_offer", { ...post, company, is_new_company: true })).toMatchObject({ company: `${company} (new)` });
    expect(await tool("add_company", { name: company, is_new_company: true, dry_run: true })).toMatchObject({ would_publish: { name: company }, already_known: null });
  }
  expect(await tool("add_company", { name: "Moonlight", linkedin: "linkedin.com/company/zenith", dry_run: true })).toEqual({ error: expect.stringContaining("Zénith (zenith) already has this LinkedIn page") });
  expect(await tool("add_company", { name: "Moonlight", linkedin: "https://fr.linkedin.com/company/Moonlight/?trk=x", dry_run: true })).toMatchObject({ would_publish: { linkedin: "https://www.linkedin.com/company/moonlight" } });
  for (const person of [{ linkedin: "https://www.linkedin.com/in/somebody" }, { website: "https://www.linkedin.com/in/somebody" }, { apply_email: "first.last@moonlight.example" }]) expect(await tool("add_company", { name: "Moonlight", ...person, dry_run: true }), JSON.stringify(person)).toHaveProperty("error");
  expect(writes).toEqual([]);
});
test("another name of a company is recorded, found, logged and undone, and never taken from another company", async () => {
  known();
  const names = () => db.company_aliases.filter((a) => a.company_id === "orbitech").map((a) => a.alias), set = (other_names: string[], more: object = {}) => tool("change", { kind: "company", id: "orbitech", changes: { other_names }, ...more });
  expect(await set(["  Orbi   Tech ", "ORBITECH Labs"], { dry_run: true })).toMatchObject({ before: { other_names: [] }, after: { other_names: ["orbi tech", "orbitech labs"] } });
  expect(writes).toEqual([]);
  for (const taken of ["zénith", "Old zenith name"]) expect(await set([taken])).toEqual({ error: expect.stringContaining("already called Zénith") });
  const { change_id } = await set(["Orbi Tech"]);
  expect(names()).toEqual(["orbi tech"]);
  expect(db.companies[2]).not.toHaveProperty("facts_checked_on"); // a name says nothing about its facts
  expect(await tool("check_company", { name: "Orbi Tech" })).toMatchObject({ answer: "known under another name", companies: [{ id: "orbitech" }] });
  expect(await set(["Orbitech Labs"])).toEqual({ error: expect.stringContaining('other_names (now ["orbi tech"])') }); // the list is replaced only after the person saw the old one
  await set(["Orbitech Labs"], { replaces: { other_names: ["orbi tech"] } });
  expect(names()).toEqual(["orbitech labs"]);
  const second = db.admin_changes.at(-1)!.id as string;
  await tool("undo", { change_id: second }); expect(names()).toEqual(["orbi tech"]);
  await tool("undo", { change_id }); expect(names()).toEqual([]);
  expect(db.company_aliases).toEqual([{ alias: "old zenith name", company_id: "zenith" }]);
});
test("overview starts with what is new, and the guide describes every tool and ready-made job", async () => {
  const { whats_new } = await tool("overview") as { whats_new: { date: string; what: string }[] }, dates = whats_new.map((n) => n.date);
  expect(dates).toEqual(dates.toSorted().toReversed()); expect(whats_new.length).toBeGreaterThan(0);
  const guide = readFileSync("tests/fixtures/admin-mcp-reference.txt", "utf8"), part = (title: string) => guide.split(`\n## ${title}\n`)[1].split("\n## ")[0].split("\n").filter((line) => line.startsWith("|")).map((line) => line.split("|")[1]).join();
  for (const { name } of (await result(await call({ method: "tools/list" }))).tools) expect(part("Tools"), name).toContain(`\`${name}\``);
  for (const { name } of (await result(await call({ method: "prompts/list" }))).prompts) expect(part("Ready-made jobs"), name).toContain(`\`${name}\``);
});
test("cleanup separates what is over from what somebody has to open, and changes nothing", async () => {
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), checked = `${day(0)}T08:00:00Z`;
  Object.assign(db.jobs[0], { posted_on: day(-90), last_checked_at: checked });
  db.jobs.push({ ...offer, id: "a3", title: "Unchecked", last_checked_at: `${day(-20)}T08:00:00Z` }, { ...offer, id: "a4", title: "Expired", expires_on: day(-1), last_checked_at: checked }, { ...offer, id: "a5", title: "Hidden", hidden: true });
  db.events = [["over", day(-3), null], ["late", day(5), day(-1)], ["soon", day(5), day(2)], ["undated", null, null]].map(([title, starts_on, register_by]) => ({ id: title, title, starts_on, register_by, ends_on: null, published: true }));
  const seen = await tool("cleanup"), names = (key: string) => seen[key].first.map((x: { name: string }) => x.name);
  expect(names("offers_nobody_checked_for_14_days")).toEqual(["Unchecked"]);
  expect(names("offers_posted_over_60_days_ago_but_still_on_the_employers_site")).toEqual(["Backend intern"]);
  expect(names("offers_past_their_closing_day")).toEqual(["Expired"]);
  expect([names("events_over"), names("events_with_registration_closed"), names("events_without_a_date")]).toEqual([["over"], ["late"], ["undated"]]);
  expect(seen.offers_that_look_the_same.map((pair: { name: string }[]) => pair.map((o) => o.name))).toEqual([["Backend intern", "Unchecked"]]); // one link, said once
  expect(JSON.stringify(seen)).not.toMatch(/Private to a student|Hidden/);
  expect(writes).toEqual([]);
});
test("logo auto takes the icon of the company's own site, and never a job board's or a broken one", async () => {
  const png = Buffer.alloc(33); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png); png.writeUInt32BE(13, 8); png.write("IHDR", 12); png.writeUInt32BE(128, 16); png.writeUInt32BE(128, 20); png.writeUInt32BE(crc32(png.subarray(12, 29)), 29);
  const whole = Buffer.concat([png, Buffer.from("0000000049454e44ae426082", "hex")]), asked: string[] = [];
  let body: Buffer = whole; vi.stubGlobal("fetch", async (url: string) => { asked.push(url); return new Response(new Uint8Array(body)); });
  const logo = (website: string) => tool("change", { kind: "company", id: "acme", changes: { website, logo: "auto" }, dry_run: true });
  expect(await logo("https://www.acme.example/fr")).toMatchObject({ look_at_the_logo: expect.stringContaining("domain=acme.example"), after: { logo: "a picture of their own" } });
  expect(await logo("https://www.linkedin.com/company/acme")).toEqual({ error: expect.stringContaining("own website") });
  expect(asked).toHaveLength(1);
  body = Buffer.from("<html>"); expect(await logo("https://acme.example")).toEqual({ error: expect.stringContaining("no clear logo") });
  vi.unstubAllGlobals(); expect(writes).toEqual([]);
});
test("insights count only public live offers, name the next step and its tool, and say nothing about students", async () => {
  const today = new Date().toISOString().slice(0, 10), day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  Object.assign(db.jobs[0], { posted_on: today, last_checked_at: `${today}T08:00:00Z`, expires_on: day(3) });
  db.jobs.push({ ...offer, id: "00000000-0000-4000-8000-0000000000a3", title: "Expired", posted_on: day(-2), expires_on: day(-1) }, { ...offer, id: "00000000-0000-4000-8000-0000000000a4", title: "Old, no skills", field: "devops", required_skills: [], posted_on: day(-30), last_checked_at: `${day(-30)}T08:00:00Z` });
  const seen = await tool("insights");
  expect(seen).toMatchObject({ live_offers: 2, by_company: [{ label: "Acme", offers: 2 }], skills_asked_most: [{ skill: "sql", offers: 1 }], closing_in_7_days: { count: 1 }, not_checked_for_14_days: { count: 1, first: [{ name: "Old, no skills" }] }, offers_without_skills: { count: 1 }, hiring_companies_without_logo: { count: 1 }, hiring_companies_without_linkedin: { count: 1 } });
  expect(seen.posted_per_week.at(-1)).toEqual({ from: day(-6), offers: 2 }); // the expired one was posted this week too
  expect(seen.next_steps.map((s: { tool: string }) => s.tool)).toEqual(expect.arrayContaining(["change", "add_event"]));
  expect(JSON.stringify(seen)).not.toMatch(/Private to a student|Typed by a student|Expired/);
  expect(writes).toEqual([]);
});
test("a preview saves nothing, a change is logged with what was there, and undo puts it back", async () => {
  const args = { kind: "offer", id: offer.id, changes: { city: "Tanger", required_skills: ["Docker", "PostgreSQL"], title: "Backend intern" } };
  expect(await tool("change", { ...args, dry_run: true })).toEqual({ would_change: "Backend intern", before: { city: "Rabat", required_skills: ["sql"] }, after: { city: "Tanger", required_skills: ["docker", "sql"] }, replaces: { city: "Rabat", required_skills: ["sql"] } });
  expect(writes).toEqual([]);
  // Without the old values, or with old ones that are no longer true, nothing is replaced.
  expect(await tool("change", args)).toEqual({ error: expect.stringContaining("Nothing was saved") });
  expect(await tool("change", { ...args, replaces: { city: "Fès", required_skills: ["sql"] } })).toEqual({ error: expect.stringContaining('city (now "Rabat")') });
  expect(writes).toEqual([]);
  const { change_id } = await tool("change", { ...args, replaces: { city: "Rabat", required_skills: ["sql"] } });
  expect(db.jobs[0]).toMatchObject({ city: "Tanger", required_skills: ["docker", "sql"] });
  expect(db.admin_changes).toEqual([expect.objectContaining({ id: change_id, user_id: viewer.userId, action: "change", before: { city: "Rabat", required_skills: ["sql"] } })]);
  await tool("undo", { change_id });
  expect(db.jobs[0]).toMatchObject({ city: "Rabat", required_skills: ["sql"] });
  expect(await tool("undo", { change_id })).toEqual({ error: "This change was already undone." });
});
test("a field we don't have, a wrong value or one person's address changes nothing", async () => {
  for (const [kind, id, changes] of [["offer", offer.id, { hidden: true }], ["offer", offer.id, { source_id: "x" }], ["offer", offer.id, { apply: "javascript:alert(1)" }], ["offer", offer.id, { closes_on: "tomorrow" }], ["offer", offer.id, { apply: "first.last@acme.example" }], ["offer", offer.id, { apply: "https://lnkd.in/abc" }], ["company", "acme", { website: "http://acme.example" }], ["company", "acme", { apply_email: "first.last@acme.example" }], ["company", "typed", { about: "Hello there" }]])
    expect(await tool("change", { kind, id, changes }), JSON.stringify(changes)).toHaveProperty("error");
  expect(writes).toEqual([]);
});
test("an offer lands in Morocco, at the right company, once", async () => {
  Object.assign(db, { companies: [{ id: "acme", name: "Acme", reviewed: true, is_fictional: false, cities: [], company_aliases: [] }, { id: "zenith", name: "Zenith", reviewed: true, is_fictional: false, logo: "/logos/alten.png", cities: [], company_aliases: [] }], jobs: [{ ...offer, country: "MA", education_text: null, starts_on: null, last_checked_at: "2026-12-24T00:00:00Z" }] });
  const post = { title: "Backend developer intern", company: "Zenith", type: "internship", field: "backend", required_skills: ["SQL"], apply: "https://zenith.example/1", city: "Casablanca, Maroc", dry_run: true };
  expect(await tool("add_offer", post)).toMatchObject({ would_publish: { city: "Casablanca", confirmedCompanyId: "zenith" }, company: "Zenith", company_logo: "their logo" });
  expect(await tool("add_offer", { ...post, city: "Paris" })).toEqual({ error: expect.stringContaining("isn't a Moroccan city") });
  expect(await tool("add_offer", { ...post, city: undefined })).toHaveProperty("ask");
  expect(await tool("add_offer", { ...post, company: "Zenith Maroc" })).toEqual({ error: expect.stringContaining("Zenith. Use that exact name") });
  expect(await tool("add_offer", { ...post, company: "Zenith Maroc", is_new_company: true })).toMatchObject({ company: "Zenith Maroc (new)", company_logo: expect.stringContaining("none yet") });
  db.jobs[0].hidden = true; // a closed offer still holds its link
  expect(await tool("add_offer", { ...post, apply: offer.apply_url, dry_run: false })).toMatchObject({ already_listed: offer.id, state: "closed by a reviewer" });
  expect(await tool("change", { kind: "offer", id: offer.id, changes: { city: "Paris" } })).toHaveProperty("error");
  expect(await tool("change", { kind: "offer", id: offer.id, changes: { company: "Nobody" } })).toHaveProperty("error");
  expect(writes).toEqual([]);
  await tool("change", { kind: "offer", id: offer.id, changes: { company: "zenith" }, replaces: { company_id: "acme" } });
  expect(db.jobs[0].company_id).toBe("zenith");
});
test("a logo is a whole small PNG or one of our files, and its text never goes back to the assistant", async () => {
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", set = (logo: string) => tool("change", { kind: "company", id: "acme", changes: { logo } });
  for (const bad of [`data:image/png;base64,${png.replace("mNk", "mNj")}`, `data:image/png;base64,${png.slice(0, 60)}`, "/logos/nobody-we-know.png", "https://acme.example/logo.png"]) expect(await set(bad), bad).toHaveProperty("error");
  expect(writes).toEqual([]);
  expect(JSON.stringify(await set(`data:image/png;base64,${png}`))).not.toContain(png);
  expect(db.companies[0].logo).toBe(`data:image/png;base64,${png}`);
  expect(JSON.stringify([await tool("history"), await tool("get", { kind: "company", id: "acme" })])).not.toContain(png);
});
test("closing hides an offer with its own mark, and a company closes all of its offers", async () => {
  expect(await tool("close", { kind: "company", id: "acme", dry_run: true })).toEqual({ would_close: [{ id: offer.id, name: "Backend intern" }] });
  await tool("close", { kind: "offer", id: offer.id });
  expect(db.jobs[0]).toMatchObject({ hidden: true, expires_on: null }); // the automatic check would reopen an end date
  expect((await tool("find", { kind: "offer" })).items[0].state).toBe("closed by a reviewer");
  await tool("reopen", { kind: "offer", id: offer.id });
  expect(db.jobs[0].hidden).toBe(false);
  expect((await tool("history")).map((c: Row) => c.action).sort()).toEqual(["close", "reopen"]);
});
test("the review queue says what each item lacks and what it may double, and never who sent it", async () => {
  const facts = { preferred_skills: [], tasks: [], education_text: null, monthly_mad: null, min_years: null, starts_on: null, expires_on: null, is_mine: true, user_id: "the-student" };
  db.offers_to_review = [{ ...facts, id: "00000000-0000-4000-8000-0000000000b1", company_id: "acme", company_name: "Acme", company_ready: true, title: "Backend intern", field: "backend", engagement: "internship", city: null, remote: "no", required_skills: [], apply_url: "https://acme.example/2" },
    { ...facts, id: "00000000-0000-4000-8000-0000000000b2", company_id: "typed", company_name: "Typed by a student", company_ready: false, title: "Network technician", field: "systems", engagement: "job", city: "Rabat", remote: "no", required_skills: ["sql"], apply_url: "https://typed.example/1" }];
  const event = { kind: "hackathon", organizer: null, topics: [], ends_on: null, register_by: null, place: "online", city: null, country: null, logo: null, is_mine: false, user_id: "the-student" };
  db.events = [{ id: "e1", title: "Hack the Desert", starts_on: "2027-03-01", ends_on: null, url: "https://desert.example", published: true }];
  db.events_to_review = [{ ...event, id: "00000000-0000-4000-8000-0000000000c1", title: "Desert hackathon", starts_on: null, about: "Two days of code", url: "https://www.desert.example/" }];
  Object.assign(db.companies[0], { website: "https://acme.example" });
  db.companies_to_review = [{ id: "acme-2", name: "Acme Group", website: "https://www.acme.example/fr", careers_url: null, sector: "Software", about: null, cities: ["Rabat"], logo: null, hires: ["morocco"], country: null, apply_email: null, is_mine: false, user_id: "the-student" }];
  const seen = await tool("review_queue");
  expect(seen).toMatchObject({ offers: [{ missing: ["city", "required_skills"], looks_like: [{ id: offer.id, name: "Backend intern" }] }, { missing: ["the company's own review first"], looks_like: [] }],
    events: [{ missing: ["date", "organizer"], looks_like: [{ id: "e1", name: "Hack the Desert" }] }], companies: [{ missing: ["careers_url", "linkedin", "about", "logo"], looks_like: [{ id: "acme", name: "Acme" }] }] });
  expect(JSON.stringify(seen)).not.toMatch(/the-student|is_?mine|Private to a student/i);
  expect(writes).toEqual([]);
});
test("a skipped opening leaves the list, and the automatic check brings it back only after an undo", async () => {
  const url = "https://boards.greenhouse.io/nuitee/jobs/1234567", listed = async () => (await tool("review_queue")).found_automatically_but_not_sure.map((o: { url: string }) => o.url);
  db.companies.push({ id: "nuitee", name: "Nuitée", reviewed: true, is_fictional: false });
  db.offer_checks = [{ slot: "this-slot", finished_at: "2026-12-24T06:00:00Z", boards: 0, found: 0, added: 0, closed: 0, failed: [], unsure: [] }];
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ jobs: [{ id: 1234567, title: "Backend developer", absolute_url: url, updated_at: "2026-12-20T00:00:00Z", content: "Docker, SQL and Node.js" }] })));
  await tool("check_offers_now"); expect(await listed()).toEqual([url]);
  const { skipped, ...rest } = await tool("skip_openings", { urls: [`${url}?utm_source=mail`, offer.apply_url], reason: "Not for beginners" });
  expect(skipped).toEqual([{ title: "Backend developer", company: "Nuitée", change_id: expect.any(String) }]);
  expect(rest).toMatchObject({ not_on_the_list: [offer.apply_url], tip: expect.stringContaining("Use close") });
  expect(db.admin_changes).toEqual([expect.objectContaining({ id: skipped[0].change_id, user_id: viewer.userId, action: "skip", after: { reason: "Not for beginners" }, undone_at: null })]);
  expect(await listed()).toEqual([]);
  await tool("check_offers_now"); expect(await listed()).toEqual([]); // their site still has it
  await tool("undo", { change_id: skipped[0].change_id });
  await tool("check_offers_now"); expect(await listed()).toEqual([url]);
  vi.unstubAllGlobals(); expect(db.jobs[0]).toEqual(offer);
});
test("the ready-made jobs are listed, and each one asks for a yes before it changes anything", async () => {
  const { prompts } = await result(await call({ method: "prompts/list" })) as { prompts: { name: string }[] };
  expect(prompts.map((p) => p.name)).toEqual(["daily", "students", "check-jobs", "research-company", "find-stories", "add-story", "add-job", "review", "clean-up", "complete-companies", "report"]);
  for (const { name } of prompts.filter((p) => p.name !== "report")) expect((await result(await call({ method: "prompts/get", params: { name } }))).messages[0].content.text, name).toMatch(/my yes/);
});
test("switches take only on or off, and a notice can be undone", async () => {
  expect(await tool("set_switch", { setting: "ai", value: "maybe" })).toEqual({ error: "Say on or off." });
  const { change_id } = await tool("set_switch", { setting: "notice", value: "Maintenance at 18:00" });
  expect(db.settings).toEqual([expect.objectContaining({ name: "notice", value: "Maintenance at 18:00" })]);
  await tool("undo", { change_id });
  expect(db.settings).toEqual([expect.objectContaining({ name: "notice", value: "" })]);
  expect(await tool("set_switch", { setting: "demo", value: "off" })).toMatchObject({ setting: "demo", before: "on", now: "off" });
  expect(await tool("set_switch", { setting: "demo", value: "on" })).toMatchObject({ before: "off", now: "on" });
});
test("a pasted post is read with our own rules, and says what is missing", async () => {
  expect(await tool("read_text", { text: "ACME recrute un Développeur Python à Rabat. CDI. Docker. Envoyez votre CV en message privé." })).toMatchObject({ what: "offer", facts: { title: "Développeur Python", company: "ACME", city: "Rabat", engagement: "job" }, missing: [expect.stringContaining("link of their post")] });
});

const online = { company: "Acme", title: "Backend internship (PFE)", kind: "application", source: "online", url: "https://blog.example/how-i-got-in", steps: ["Online coding test"], asked: ["SQL"] };
const friend = { company: "ACME", title: "DevOps internship", kind: "work", source: "friend", advice: "Know your own projects well." };
test("UX-94: a story the team collected is previewed, published once with its origin, and hidden again by undo", async () => {
  expect(await tool("add_story", { ...online, dry_run: true })).toMatchObject({ would_publish: { company: "Acme", url: online.url }, students_see: expect.stringContaining("Team story"), missing: expect.arrayContaining(["ending", "advice"]), stories_we_have_there: 0 });
  expect(writes).toEqual([]);
  const { published, change_id } = await tool("add_story", online);
  expect(db.collected_stories).toEqual([expect.objectContaining({ company_id: "acme", published: true, agreed_on: null })]);
  expect(db.admin_changes).toEqual([expect.objectContaining({ kind: "story", item_id: published, label: "Acme: Backend internship (PFE)" })]);
  expect((await tool("add_story", { ...online, url: `${online.url}?utm_source=x` })).error).toMatch(/already have this page/);
  expect((await tool("add_story", { ...online, url: "https://other.example/story" })).error).toMatch(/not_a_duplicate/);
  expect(await tool("find", { kind: "story", text: "acme sql" })).toMatchObject({ total: 1, items: [{ company: "Acme", state: "published", source: "online" }] });
  expect(await tool("check_company", { name: "Acme" })).toMatchObject({ companies: [{ stories: 1 }] });
  await tool("undo", { change_id });
  expect(db.collected_stories[0].published).toBe(false);
  await tool("reopen", { kind: "story", id: published }); expect(db.collected_stories[0].published).toBe(true);
  await tool("close", { kind: "story", id: published }); expect(db.collected_stories[0].published).toBe(false);
});
test("UX-94: a friend must have agreed, and a private chat, a profile, a contact, an empty story or an unknown company is refused", async () => {
  expect((await tool("add_story", friend)).error).toMatch(/Ask them first/);
  for (const [wrong, says] of [
    [{ ...online, url: undefined }, /needs the link/], [{ ...online, url: "https://chat.whatsapp.com/abc" }, /private/], [{ ...online, url: "https://www.facebook.com/groups/1/posts/2" }, /private/], [{ ...online, url: "https://www.linkedin.com/in/someone" }, /profile/], [{ ...online, url: "http://blog.example" }, /https/],
    [{ ...friend, agreed: true, url: online.url }, /no link/], [{ ...friend, agreed: true, advice: "Write to someone@acme.example" }, /Leave out links, emails/], [{ ...friend, agreed: true, advice: undefined }, /says nothing yet/], [{ ...friend, agreed: true, company: "Nowhere Labs" }, /add_company/],
  ] as const) expect((await tool("add_story", wrong)).error, JSON.stringify(wrong)).toMatch(says);
  expect(db.collected_stories ?? []).toEqual([]);
  await tool("add_story", { ...friend, agreed: true });
  expect(db.collected_stories).toEqual([expect.objectContaining({ source: "friend", url: null, agreed_on: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) })]);
  expect((await tool("review", { kind: "story", id: "x", decision: "publish" })).error).toBeTruthy(); // students' own stories stay on the site
});
test("UX-94: a hiring company without a story is listed and searched by default, until it has one", async () => {
  expect(await tool("story_gaps")).toMatchObject({ total: 1, companies: [{ id: "acme", live_offers: 1 }] });
  expect((await tool("check_company", { name: "Acme" })).next).toMatch(/add_story/);
  expect((await tool("check_company", { name: "Brand New Co" })).next).toMatch(/by name only.*add_story/);
  await tool("add_story", { ...friend, agreed: true });
  expect(await tool("story_gaps")).toMatchObject({ total: 0 });
  expect((await tool("check_company", { name: "Acme" })).next).not.toMatch(/add_story/);
});

test("UX-95: usage shows counts with names, hides what fewer than 3 people did, and says what to improve with its number", async () => {
  const many = Array.from({ length: 4 }, (_, i) => ({ user_id: `u${i}`, active_path_id: "backend", engagement: "internship", cities: ["Rabat"], interests: [] }));
  Object.assign(db, { profiles: [...many, { user_id: "u9", active_path_id: "security", engagement: "job", cities: ["Oujda"], interests: [] }], cvs: many.slice(0, 2), projects: many, experiences: [{ user_id: "u1", company_id: "acme", aggregate_consent: true }, { user_id: "u2", company_id: "hidden", aggregate_consent: false }],
    "rpc students_using": [{ feature: "cvs", students: 2 }, { feature: "projects", students: "4" }],
    "rpc work_history": [{ part: "all", what: null, people: 4 }, { part: "year", what: "2026", people: null }],
    "rpc usage_between": [{ kind: "visit", what: "any page", times: "90", people: "12", most: 12 }, { kind: "page", what: "/opportunities/*", times: 40, people: 8, most: 8 }, { kind: "action", what: "apply", times: 1, people: 1, most: 1 }, { kind: "company", what: "acme", times: 9, people: 5, most: 5 }, { kind: "offer", what: offer.id, times: 4, people: 2, most: 2 }, { kind: "search", what: "skill: rust", times: 6, people: 4, most: 4 }, { kind: "search", what: "city: Oujda", times: 2, people: 1, most: 1 }, { kind: "search", what: "skill: react", times: 7, people: 7, most: 1 }] });
  const seen = await tool("usage"), text = JSON.stringify(seen);
  expect(seen).toMatchObject({ visits: { people_per_day_added_up: 12, pages_opened: 90 }, companies_opened: [{ name: "Acme", people: 5, stories: 0 }], offers_opened: [], searches: [{ search: "skill: rust", live_offers: 0 }], preferences: { looking_for: [{ label: "internship", students: 4 }], cities: [{ label: "Rabat", students: 4 }] } });
  expect(seen.features_students_use).toEqual(expect.arrayContaining([{ feature: "Add a CV", students: "fewer than 3" }, { feature: "Bring in projects", students: 4 }]));
  expect(seen.students_worked_at).toEqual([{ company: "Acme", students: 4, years: ["2026"], types: [] }]);
  expect(seen.signals.map((s: { do: string }) => s.do)).toEqual(expect.arrayContaining(["Find a story about Acme", "Look at the offer page", "Look at Events", expect.stringMatching(/offers that ask for/)]));
  expect(text).not.toMatch(/Oujda|"u\d"|user_id/);
});
test("UX-96: feedback is read without its author, answered after a preview, and the answer can be undone", async () => {
  db.feedback = [{ id: "00000000-0000-4000-8000-0000000000f1", user_id: "secret-student", kind: "problem", body: "The CV page is slow", status: "new", answer: null, created_at: "2026-12-24T10:00:00Z" }];
  const read = await tool("feedback"); expect(read).toMatchObject({ new: { problem: 1, idea: 0 }, items: [{ text: "The CV page is slow" }], reported: [] });
  const id = read.items[0].id, answer = { id, status: "planned", answer: "Thank you, we look at it." };
  expect(await tool("answer_feedback", { ...answer, dry_run: true })).toMatchObject({ student_reads: "We plan to do it. Thank you, we look at it." }); expect(writes).toEqual([]);
  const { change_id } = await tool("answer_feedback", answer); expect(db.feedback[0]).toMatchObject({ status: "planned", answer: answer.answer });
  await tool("undo", { change_id }); expect(db.feedback[0]).toMatchObject({ status: "new", answer: null });
  expect((await tool("answer_feedback", { ...answer, id: "nope" })).error).toMatch(/No feedback/);
});

test("UX-105: research is previewed, published, updated with its old numbers shown, and undone", async () => {
  const fact = { kind: "figure", title: "SQL shows up on hired profiles", detail: "SQL is in few posts, but many hired people list it.", points: [{ label: "SQL", value: 10, other: 30 }], series: ["In posts", "Hired"], unit: "%", skills: ["sql"], cv: true, source: "World Bank", url: "https://www.worldbank.org/study", published_on: "2026-06-01", data_from: "LinkedIn, 2023" };
  expect(await tool("add_research", { ...fact, dry_run: true })).toMatchObject({ would_publish: { title: fact.title }, students_see_it_on: ["/market", "/cv"] });
  expect(db.research ?? []).toHaveLength(0);
  const added = await tool("add_research", fact), id = added.published as string;
  expect(db.research[0]).toMatchObject({ published: true, points: [{ label: "SQL", value: 10, other: 30 }] });
  expect((await tool("add_research", fact)).error).toMatch(/already have this title/);
  const points = [{ label: "SQL", other: 35, value: 12 }], preview = await tool("change", { kind: "research", id, changes: { points }, dry_run: true });
  expect((await tool("change", { kind: "research", id, changes: { points } })).error).toMatch(/Nothing was saved/);
  const changed = await tool("change", { kind: "research", id, changes: { points }, replaces: preview.replaces });
  expect(db.research[0].points).toEqual(points);
  await tool("undo", { change_id: changed.change_id });
  expect(db.research[0].points).toEqual([{ label: "SQL", value: 10, other: 30 }]);
  await tool("undo", { change_id: added.change_id });
  expect(db.research[0].published).toBe(false);
});
test("UX-105: research needs an https page, a real date and pairs that match their names", async () => {
  const fact = { kind: "news", title: "A plan for digital jobs", detail: "It is a goal, not a result yet.", source: "Ministry", url: "https://www.mmsp.gov.ma/plan", published_on: "2026-06-01" };
  expect((await tool("add_research", { ...fact, url: "http://plain.example" })).error).toMatch(/https/);
  expect((await tool("add_research", { ...fact, published_on: "2999-01-01" })).error).toMatch(/future/);
  expect((await tool("add_research", { ...fact, points: [{ label: "A", value: 1 }], series: ["One", "Two"] })).error).toMatch(/value and other/);
  expect(db.research ?? []).toHaveLength(0);
});
