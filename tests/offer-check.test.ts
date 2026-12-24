// The automatic offer check (docs/job-sourcing.md, "Automatic check"). SRC-38: made-up answers in each board's real format, no test reads a live board.
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { ProofSummary } from "@/components/opportunities/proof-list";
import { evidence } from "@/fixtures/demo";
import { Job } from "@/lib/contracts";
import { canonicalLink } from "@/lib/duplicates";
import { yearsAsked } from "@/lib/listing";
import { isTechOffer } from "@/lib/offers";
import { roleOfTitle } from "@/lib/roles";
import addedByHand from "@/sources/employer-careers.json";
import { matchJob } from "@/services/ranking";
import { checkFailed, checkOffers, examine, judge, moreSkills, planChanges, readAgain, wanted, type Owned, type Stored, type Verdict } from "@/services/offer-check";
import { readBoard, type Board, type Opening } from "@/sources/boards";

type Row = Record<string, unknown>;
const { db, saved } = vi.hoisted(() => ({ db: {} as Record<string, Row[]>, saved: [] as { table: string; values: Row; where: Row }[] }));
/** Just enough of the query builder for one whole check: it filters nothing but `in`, and remembers what is saved. */
vi.mock("@/services/identity/admin", () => ({ importClient: () => ({ rpc: async () => ({ data: "slot", error: null }), from: (table: string) => {
  let rows = db[table] ?? [], values: Row | null = null; const where: Row = {}, q: Row = {};
  for (const name of ["select", "neq", "is", "limit"]) q[name] = () => q;
  q.eq = (column: string, value: unknown) => { where[column] = value; return q; };
  q.in = (column: string, all: unknown[]) => { where[column] = all; rows = rows.filter((row) => all.includes(row[column])); return q; };
  q.update = (next: Row) => { values = next; return q; };
  q.then = (done: (answer: object) => unknown) => {
    if (values) saved.push({ table, values, where });
    const others = table === "jobs" && !where.source_id; // the question about every other source: there is none here
    return Promise.resolve({ data: others ? [] : rows, error: null }).then(done);
  };
  return q;
} }) }));

const now = new Date("2026-12-24T07:17:00Z");
const board: Board = { companyId: "example-works", kind: "smartrecruiters", slug: "Example" };
const opening = (over: Partial<Opening> = {}): Opening => ({ id: "7440000000001", title: "Développeur Python", type: "Permanent", city: "Rabat", inMorocco: true, postedOn: "2026-12-20", url: "https://jobs.example.com/7440000000001", text: null, ...over });
const listing = "Vous développez nos API en Python et SQL.\nDocker serait un plus.\nBac+5 en informatique.";
const outcome = (verdict: Verdict) => "publish" in verdict ? "publish" : "unsure" in verdict ? `unsure: ${verdict.unsure}` : `skip: ${verdict.skip}`;

test("every board format becomes the same plain opening, page after page", async () => {
  const asked: string[] = [];
  const smart = await readBoard(board, async (url) => {
    asked.push(url);
    return JSON.stringify({ totalFound: 101, content: [{ id: `74400000000${asked.length}`, name: "Développeur", releasedDate: "2026-12-20T09:00:00.000Z", location: { city: "Dar-el-Beida", country: "ma" }, typeOfEmployment: { label: "Intern" } }] });
  });
  expect(asked.map((url) => new URL(url).searchParams.get("offset"))).toEqual(["0", "100"]);
  expect(smart).toHaveLength(2);
  expect(smart[0]).toMatchObject({ city: "Casablanca", inMorocco: true, type: "Intern", postedOn: "2026-12-20", text: null });

  const place = (id: number, name: string | null) => ({ id, title: "Data Engineer", absolute_url: `https://example.com/jobs/${id}`, updated_at: "2026-12-19T10:00:00-05:00", location: { name }, content: "&lt;p&gt;Python &amp;amp; SQL&lt;/p&gt;&lt;script&gt;alert(1)&lt;/script&gt;" });
  const green = await readBoard({ companyId: "x", kind: "greenhouse", slug: "x" }, async () => JSON.stringify({ jobs: [place(1, "Capital Tower, Casablanca, Maroc"), place(2, "Boston, Massachusetts"), place(3, "Remote, Morocco"), place(4, null), place(5, "El Jadida")] }));
  expect(green.map((o) => [o.city, o.inMorocco])).toEqual([["Casablanca", true], [null, false], [null, true], [null, null], ["El Jadida", true]]);
  expect(green[0].text).toBe("Python & SQL");

  const rss = await readBoard({ companyId: "y", kind: "teamtailor", slug: "careers.example.com" }, async () => `<rss><channel><item><title><![CDATA[Stage PFE & Java]]></title><link>https://careers.example.com/jobs/123456-stage</link><pubDate>Sat, 19 Dec 2026 10:00:00 +0100</pubDate><description>&lt;p&gt;Spring&lt;/p&gt;</description><tt:locations><tt:location><tt:city>Tanger</tt:city></tt:location></tt:locations></item></channel></rss>`);
  expect(rss).toEqual([{ id: "123456", title: "Stage PFE & Java", type: "", city: "Tanger", inMorocco: true, postedOn: "2026-12-19", url: "https://careers.example.com/jobs/123456-stage", text: "Spring" }]);
});

test("a maintenance page is a failed board, never an empty one", async () => {
  await expect(readBoard(board, async () => "<html>Back soon</html>")).rejects.toThrow();
  await expect(readBoard(board, async () => JSON.stringify({ message: "limit" }))).rejects.toThrow();
  expect(checkFailed({ boards: 14, found: 600, added: 0, closed: 0, failed: ["A", "B"] })).toBe(false);
  expect(checkFailed({ boards: 14, found: 200, added: 0, closed: 0, failed: ["A", "B", "C", "D", "E"] })).toBe(true);
  expect(checkFailed({ boards: 14, found: 0, added: 0, closed: 0, failed: [] })).toBe(true);
});

test("the title alone drops senior, business and foreign roles", () => {
  for (const title of ["Développeur Java", "Junior à Senior DevOps", "Software Engineer", "Stage PFE 2027", "SOC Analyste N1"]) expect(wanted(opening({ title })), title).toBe(true);
  for (const title of ["Testeur UAT confirmé", "QA Automation Expérimenté", "Lead Backend", "Ingénieur Système Linux N3", "SAP Sales Specialist", "Conformité et Sécurité Financière", "Consultant Pilotage Cloud", "Comptable", "Pilote PEPP / Secteur Automobile"]) expect(wanted(opening({ title })), title).toBe(false);
  expect(wanted(opening({ inMorocco: false }))).toBe(false);
});

test("a title names the job, not the tool or the sector beside it", () => {
  const role = (title: string) => roleOfTitle(title)?.id ?? null;
  expect(role("Azure Backend Engineer")).toBe("backend");
  expect(role("Ingénieur Cloud AWS")).toBe("cloud");
  expect(role("Test & Validation system engineer")).toBe("validation"); // cars and devices got their own role; QA is software
  expect(role("Développeur.NET")).toBe("backend");
  expect(role("Ingénieur Montage (secteur automobile)")).toBeNull();
  expect(role("Développeur mobile Flutter")).toBe("mobile");
});

test("a clear offer is published with what the listing says, and its degree line is quoted, never a filter", () => {
  const verdict = judge(board, opening({ title: "Développeur Python (H/F)" }), listing, now);
  expect(verdict).toMatchObject({ publish: { id: "example-works-7440000000001", title: "Développeur Python", field: "backend", engagement: "job", country: "MA", city: "Rabat", remote: "no", requiredSkills: ["python", "api-endpoints", "sql"], preferredSkills: ["docker"], educationText: "Bac+5 en informatique.", isFictional: false, monthlyMad: null, expiresOn: null } });
});

test("doubtful offers wait for a person, and the reason is written", () => {
  expect(outcome(judge(board, opening({ title: "Stage PFE 2027" }), "Python, Docker et React.", now))).toContain("title doesn't say");
  expect(outcome(judge(board, opening({ inMorocco: null }), listing, now))).toContain("where the work is");
  expect(outcome(judge(board, opening({ title: "Développeur Full Stack" }), "Rejoignez notre réseau. Voir https://example.com", now))).toContain("no technical skill");
  expect(outcome(judge(board, opening({ title: "System Engineer / Doors" }), "Gestion des exigences avec Git et Java.", now))).toContain("don't fit its title");
});

test("other jobs never come in: 3 years or more, business roles, or no tech at all", () => {
  expect(outcome(judge(board, opening(), `${listing}\nExpérience de 3 à 5 ans exigée.`, now))).toBe("skip: asks for 3 years of experience");
  expect(outcome(judge(board, opening(), `${listing}\nUne première expérience de 1 à 3 ans.`, now))).toBe("publish");
  expect(outcome(judge(board, opening({ title: "Stage PFE Sales / CRM" }), "CRM, analyse de données et reporting.", now))).toContain("skip");
  expect(outcome(judge(board, opening({ title: "Stagiaire Comptabilité" }), "Excel et rigueur.", now))).toContain("skip");
  expect(yearsAsked("Notre société a 25 ans. Vous avez 2 ans d'expérience.")).toBe(2);
  expect(yearsAsked("Créée il y a 10 ans.")).toBeNull();
});

test("an internship filed as a permanent job is still an internship, and \"experience, internship included\" isn't one", () => {
  const kind = (text: string) => { const v = judge(board, opening(), text, now); return "publish" in v ? v.publish.engagement : outcome(v); };
  expect(kind(`${listing}\nDurée du stage : 6 mois.`)).toBe("internship");
  expect(kind(`${listing}\nPremière expérience (stage de fin d'études compris).`)).toBe("job");
});

const stored = (over: Partial<Stored> = {}): Stored => ({ id: "example-works-7440000000001", companyId: "example-works", title: "Développeur Python", city: "Rabat", lastCheckedAt: "2026-12-23T19:17:00Z", expiresOn: null, ...over });
const read = (openings: Opening[], verdicts: [string, Verdict][] = []) => ({ board, openings, verdicts: new Map(verdicts) });
const names = new Map([["example-works", "Example Works"]]);

test("an offer stays while its board lists it, closes after two misses, and comes back if it returns", () => {
  expect(planChanges([stored()], [read([opening()])], names, now)).toMatchObject({ seen: [stored().id], close: [], add: [] });
  expect(planChanges([stored()], [read([])], names, now).close).toEqual([stored().id]);
  expect(planChanges([stored({ lastCheckedAt: "2026-12-24T01:17:00Z" })], [read([])], names, now).close).toEqual([]);
  expect(planChanges([stored({ expiresOn: "2026-12-22" })], [read([opening()])], names, now).reopen).toEqual([stored().id]);
});

test("a silent board closes nothing, and offers we checked by hand are left alone", () => {
  expect(planChanges([stored()], [], names, now).close).toEqual([]);
  expect(planChanges([stored({ id: "example-works-pfe-2027" })], [read([])], names, now)).toMatchObject({ close: [], seen: [] });
});

test("the same role twice in one city is one offer, and a doubt keeps only a title, a company, a link and a reason", () => {
  const twin = opening({ id: "7440000000002", title: "Développeur  Python" }), odd = opening({ id: "7440000000003", title: "Stage PFE 2027" });
  const verdicts = [opening(), twin].map((o) => [o.id, judge(board, o, listing, now)] as [string, Verdict]);
  const plan = planChanges([], [read([opening(), twin, odd], [...verdicts, [odd.id, { unsure: "The title doesn't say which tech role it is." }]])], names, now);
  expect(plan.add).toHaveLength(1);
  expect(plan.unsure).toEqual([{ title: "Stage PFE 2027", company: "Example Works", url: odd.url, why: "The title doesn't say which tech role it is." }]);
});

test("only possible openings are opened, and a page that fails is tried again next time", async () => {
  const opened: string[] = [];
  const page = (id: string, name: string) => ({ id, name, releasedDate: "2026-12-20T09:00:00Z", location: { city: "Rabat", country: "ma" }, typeOfEmployment: { label: "Permanent" } });
  const result = await examine(board, new Set(["example-works-1"]), now, async (url) => {
    if (url.includes("limit=")) return JSON.stringify({ totalFound: 4, content: [page("1", "Développeur Java"), page("2", "Comptable"), page("3", "Développeur PHP"), page("4", "Développeur Python")] });
    opened.push(url.split("/").at(-1)!);
    if (url.endsWith("/3")) throw new Error("timeout");
    return JSON.stringify({ jobAd: { sections: { companyDescription: { text: "We love Rust" }, jobDescription: { text: "<p>Python et SQL</p>" } } } });
  });
  expect(opened.sort()).toEqual(["3", "4"]);
  expect([...result.verdicts.keys()]).toEqual(["4"]);
  expect(result.verdicts.get("4")).toMatchObject({ publish: { requiredSkills: ["python", "sql"] } });
});

test("an opening a reviewer skipped, or already added by hand, is neither added nor asked again", () => {
  const clear = opening(), odd = opening({ id: "7440000000003", title: "Stage PFE 2027", url: "https://jobs.example.com/7440000000003" });
  const reads = [read([clear, odd], [[clear.id, judge(board, clear, listing, now)], [odd.id, { unsure: "The title doesn't say which tech role it is." }]])];
  expect(planChanges([], reads, names, now)).toMatchObject({ add: [{ applyUrl: clear.url }], unsure: [{ url: odd.url }] });
  expect(planChanges([], reads, names, now, new Set([clear.url, odd.url].map(canonicalLink)))).toMatchObject({ add: [], unsure: [] });
});

test("the same doubt twice in one city is asked once, and in two cities each one names its city", () => {
  const doubt: Verdict = { unsure: "It names no technical skill we know." }, at = (id: string, city: string | null, title = "Testeur logiciel") => opening({ id, city, title, url: `https://jobs.example.com/${id}` });
  const ask = (openings: Opening[]) => planChanges([], [read(openings, openings.map((o) => [o.id, doubt]))], names, now).unsure.map((o) => [o.title, o.url.at(-1)]);
  expect(ask([at("1", "Rabat"), at("2", "Rabat", "Testeur  Logiciel (H/F)")])).toEqual([["Testeur logiciel", "1"]]);
  expect(ask([at("1", "Rabat"), at("2", "Oujda"), at("3", null), at("4", "Rabat", "Autre titre")])).toEqual([["Testeur logiciel, Rabat", "1"], ["Testeur logiciel, Oujda", "2"], ["Testeur logiciel, city not given", "3"], ["Autre titre", "4"]]);
});

const owned = (over: Partial<Owned> = {}): Owned => ({ ...stored(), id: "alten-7440000000001", companyId: "alten", rowId: "row-1", hidden: false, required: ["sap"], preferred: [], ...over });

test("only our own open offers with two skills or fewer are read again, 6 per check at most, and each gets its turn", () => {
  expect(readAgain([owned()], now)).toHaveLength(1);
  const byHand = addedByHand.find((o) => o.companyId === "alten")!;
  for (const kept of [{ required: ["sap", "sql"], preferred: ["git"] }, { hidden: true }, { expiresOn: "2026-12-01" }, { id: byHand.id }, { id: "alten-pfe-2027" }, { companyId: "example-works" }]) expect(readAgain([owned(kept)], now), JSON.stringify(kept)).toEqual([]);
  const many = Array.from({ length: 15 }, (_, i) => owned({ id: `alten-${7440000000001 + i}` }));
  const turns = [0, 6, 12].map((hours) => readAgain(many, new Date(now.getTime() + hours * 3_600_000)).map((o) => o.id));
  expect(turns.map((ids) => new Set(ids).size)).toEqual([6, 6, 6]);
  expect(new Set(turns.flat()).size).toBe(15);
});

test("a second reading adds the skills the listing names, once, and never removes or moves one", () => {
  const verdict = judge(board, opening(), listing, now); // python, api-endpoints and sql, with docker as a plus
  const again = (offer: Owned, v: Verdict = verdict) => moreSkills([offer], [{ board: { ...board, companyId: "alten" }, openings: [], verdicts: new Map([["7440000000001", v]]) }]).map(({ job }) => [job.requiredSkills, job.preferredSkills]);
  expect(again(owned({ required: [] }))).toEqual([[["python", "api-endpoints", "sql"], ["docker"]]]);
  expect(again(owned({ required: ["sap"], preferred: ["python"] }))).toEqual([[["sap", "api-endpoints", "sql"], ["python", "docker"]]]);
  expect(again(owned({ required: ["python", "api-endpoints", "sql"], preferred: ["docker"] }))).toEqual([]); // nothing new, nothing to save
  expect(again(owned(), { unsure: "The skills it names don't fit its title." })).toEqual([]);
  expect(moreSkills([owned()], [])).toEqual([]); // its board didn't answer
});

test("a whole check completes a thin offer, and leaves the one a reviewer corrected as it is", async () => {
  const row = (n: number, over: Row = {}) => ({ id: `row-${n}`, source_id: "employer-careers", external_id: `nuitee-700000${n}`, company_id: "nuitee", title: `Backend developer ${n}`, city: "Rabat", last_checked_at: "2026-12-24T01:17:00Z", expires_on: null, hidden: false, required_skills: ["sql"], preferred_skills: [], ...over });
  Object.assign(db, { jobs: [row(1), row(2)], admin_changes: [{ item_id: "row-2" }], companies: [{ id: "nuitee", name: "Nuitée" }],
    sources: [{ id: "employer-careers", name: "Example", scope: "morocco", allow_retrieve: true, allow_display: true, allow_store: true, allow_rank: true, allow_send_to_model: false, permission_ref: "test", attribution: "Example", reviewed_on: "2026-12-23", retention_days: 30, is_fictional: false }] });
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ jobs: [1, 2].map((n) => ({ id: Number(`700000${n}`), title: `Backend developer ${n}`, absolute_url: `https://boards.example.com/${n}`, updated_at: "2026-12-20T00:00:00Z", location: { name: "Rabat, Morocco" }, content: "Node.js, SQL and Docker" })) })));
  await checkOffers(now);
  vi.unstubAllGlobals();
  expect(saved.filter((s) => "required_skills" in s.values)).toEqual([{ table: "jobs", values: { required_skills: ["sql", "nodejs", "docker"], preferred_skills: [] }, where: { id: "row-1", required_skills: "{sql}", preferred_skills: "{}" } }]);
});

test("office tools say what a support job uses, but never make a tech offer or move a score", () => {
  const office = { title: "Assistante administrative", field: "backend" as const, tasks: [] };
  expect(isTechOffer({ ...office, requiredSkills: ["microsoft-365"] })).toBe(false);
  expect(isTechOffer({ ...office, requiredSkills: ["windows", "microsoft-365", "jira"] })).toBe(false);
  expect(outcome(judge(board, opening({ title: "Technicien support informatique" }), "Vous utilisez Office 365, Jira et Windows 11.", now))).toContain("no technical skill");
  const student = (skills: string[], engagement: Job["engagement"]) => ({ path: null, evidence: [...evidence, ...skills.map((skill) => ({ ...evidence[0], id: skill, skill, status: "confirmed" as const }))], preferences: { engagement, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null } });
  const scores = (skills: string[]) => addedByHand.map((raw) => { const job = Job.parse(raw); return matchJob({ ...job, expiresOn: null }, student(skills, job.engagement), { visible: false, companyId: job.companyId, field: job.field }, "2026-12-24")?.fit; });
  const known = ["python", "java", "sql", "linux"];
  expect(scores(known).some((fit) => fit! > 0)).toBe(true);
  expect(scores([...known, "windows", "microsoft-365", "jira"])).toEqual(scores(known));
});

test("a support technician or a functional tester is clear from the tools the listing states", () => {
  const verdict = (title: string, text: string) => { const v = judge(board, opening({ title }), text, now); return "publish" in v ? v.publish.requiredSkills : outcome(v); };
  expect(verdict("Technicien Helpdesk N1", "Vous gérez les comptes dans Active Directory et les tickets dans GLPI. Bases en TCP/IP.")).toEqual(["active-directory", "glpi", "networking"]);
  expect(verdict("IT support technician", "You set up laptops with SCCM and Intune, on Windows 11 and our network of offices. Networks basics needed.")).toEqual(["device-management", "windows", "networking"]);
  expect(verdict("Testeur fonctionnel", "Vous écrivez les plans de test et suivez les tests fonctionnels dans Jira.")).toEqual(["testing", "functional-testing", "jira"]);
  expect(verdict("Testeur fonctionnel", "Vous aimez le travail en équipe.")).toContain("no technical skill"); // its title alone proves nothing
});

test("an offer card says when we found no skill, and never says so about one that names a plus", () => {
  const card = (bonus?: string[]) => renderToStaticMarkup(ProofSummary({ skills: [], tasks: [], bonus }));
  expect(card()).toContain("names no skill we know. Read the full offer before you apply.");
  expect(card(["docker"])).toContain("Docker");
  expect(card(["docker"])).not.toContain("no skill");
});

test("of two equal titles students see the one asking for less experience, and skipping an opening skips its twin", () => {
  const hard = opening({ id: "7440000000011", postedOn: "2026-12-23" }), easy = opening({ id: "7440000000012", postedOn: "2026-12-01" });
  const publish = (o: Opening, minYears: number) => { const v = judge(board, o, listing, now); if (!("publish" in v)) throw new Error("the example must be a clear offer"); return [o.id, { publish: { ...v.publish, minYears } }] as [string, Verdict]; };
  expect(planChanges([], [read([hard, easy], [publish(hard, 2), publish(easy, 0)])], names, now).add.map((job) => job.minYears)).toEqual([0]);
  const url = (n: number) => `https://jobs.example/${n}`, twins = [1, 2].map((n) => opening({ id: `744000000002${n}`, title: "Stage PFE 2027", url: url(n) }));
  const doubts = twins.map((o) => [o.id, { unsure: "The title doesn't say which tech role it is." }] as [string, Verdict]);
  expect(planChanges([], [read(twins, doubts)], names, now).unsure).toHaveLength(1);
  expect(planChanges([], [read(twins, doubts)], names, now, new Set([canonicalLink(url(1))])).unsure).toEqual([]);
});
