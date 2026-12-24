// The automatic offer check (docs/job-sourcing.md, "Automatic check"). SRC-38: made-up answers in each board's real format, no test reads a live board.
import { expect, test } from "vitest";
import { yearsAsked } from "@/lib/listing";
import { roleOfTitle } from "@/lib/roles";
import { checkFailed, examine, judge, planChanges, wanted, type Stored, type Verdict } from "@/services/offer-check";
import { readBoard, type Board, type Opening } from "@/sources/boards";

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
