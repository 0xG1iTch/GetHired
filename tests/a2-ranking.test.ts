// A2: the matching engine (docs/system-design.md "Matching", ARCH-38 to ARCH-42). Fictional companies and people only.
import { expect, test } from "vitest";
import { AppError, Job, Match, type Evidence, type PlacementSummary } from "@/lib/contracts";
import { fitScore, matchJob, rankMatches, scoreParts, scorePreferences, type Student } from "@/services/ranking";

const today = "2026-12-22";

const evidence = (skill: string, status: Evidence["status"] = "confirmed"): Evidence => ({
  id: `ev-${skill}`, projectId: "webserv", skill, claim: `Used ${skill}`, sourceRef: "student-reported", status,
});

// The worked example in docs/architecture.md §7.2: a backend student with four confirmed skills.
const student: Student = {
  path: { id: "backend", field: "backend", title: "Backend engineering", coreSkills: ["http", "sql"], tasks: [], relatedFields: ["devops"] },
  evidence: [evidence("http"), evidence("docker"), evidence("sql"), evidence("git"), evidence("testing", "proposed"), evidence("kubernetes", "rejected")],
  preferences: { engagement: "internship", cities: ["Casablanca"], remoteOk: false, startFrom: null, minMonthlyMad: 3000 },
};

const job = (id: string, companyId: string, fields: Partial<Job>) =>
  Job.parse({
    id, sourceId: "demo-catalogue", companyId, title: "Backend intern", field: "backend", engagement: "internship", country: "MA",
    city: "Casablanca", remote: "no", requiredSkills: [], preferredSkills: [], tasks: [], educationText: null, monthlyMad: 4000,
    startsOn: null, postedOn: "2026-12-20", expiresOn: null, lastCheckedAt: "2026-12-22T12:00:00Z",
    applyUrl: `https://example.com/jobs/${id}`, isFictional: true, ...fields,
  });

const noHistory = (j: Job): PlacementSummary => ({ visible: false, companyId: j.companyId, field: j.field });
const history = (j: Job, count: number): PlacementSummary => ({ visible: true, companyId: j.companyId, field: j.field, count });

const match = (j: Job, placement = noHistory(j), who = student) => {
  const m = matchJob(j, who, placement, today);
  return m === null ? null : Match.parse(m);
};
const ids = (list: (Match | null)[], fitOnly = false) => rankMatches(list.filter((m) => m !== null), { fitOnly }).map((m) => m.job.id);

// 3 of 4 required (testing is only proposed), 2 of 3 tasks, both preferences met.
const atlas = job("atlas-backend", "atlas-labs", { requiredSkills: ["http", "docker", "sql", "testing"], tasks: ["http", "docker", "testing"] });
// 4 of 5 required, no tasks (part left out), city met but pay below the minimum.
const cedar = job("cedar-api", "cedar-tech", { title: "API intern", requiredSkills: ["http", "docker", "sql", "git", "testing"], monthlyMad: 2000 });
// 4 of 5 required (kubernetes was rejected), 2 of 5 tasks, both preferences met.
const north = job("north-backend", "north-stack", {
  requiredSkills: ["http", "docker", "sql", "git", "kubernetes"], tasks: ["http", "docker", "kubernetes", "testing", "ci"],
});
const example = () => [match(atlas, history(atlas, 3)), match(cedar), match(north, history(north, 8))];

test("the worked example scores 82.9, 84.0 and 78.0", () => {
  expect(example().map((m) => m?.fit)).toEqual([82.9, 84, 78]);
  expect(example().map((m) => m?.band)).toEqual([16, 16, 15]);
});

test("82.9 with history leads 84.0 without, and 78.0 stays below both despite eight reports", () => {
  expect(ids(example())).toEqual(["atlas-backend", "cedar-api", "north-backend"]);
});

test("fit only ignores history", () => {
  expect(ids(example(), true)).toEqual(["cedar-api", "atlas-backend", "north-backend"]);
});

test("empty parts are left out and the rest is rescaled to 100", () => {
  expect(match(cedar)?.parts).toEqual({ path: 1, skills: 0.8, evidence: null, preferences: 0.5 });
  expect(fitScore({ path: 1, skills: 0.8, evidence: null, preferences: 0.5 })).toBe(84); // (30 + 28 + 5) / 75
  expect(fitScore({ path: null, skills: 1, evidence: null, preferences: null })).toBe(100);
  expect(fitScore({ path: null, skills: null, evidence: null, preferences: null })).toBe(0);
  expect(scoreParts(atlas, { ...student, path: null }).path).toBeNull();
});

test("a related field earns half the path part, another field none", () => {
  expect(scoreParts(job("ops", "atlas-labs", { field: "devops" }), student).path).toBe(0.5);
  expect(scoreParts(job("web", "atlas-labs", { field: "frontend" }), student).path).toBe(0);
});

test("only confirmed evidence counts, and missing skills stay visible", () => {
  const m = match(atlas);
  expect(m?.met).toEqual([
    { skill: "http", evidenceIds: ["ev-http"] }, { skill: "docker", evidenceIds: ["ev-docker"] }, { skill: "sql", evidenceIds: ["ev-sql"] },
  ]);
  expect(m?.missing).toEqual(["testing"]);
  expect(match(north)?.missing).toEqual(["kubernetes"]);
});

test("a bigger count adds nothing; freshness, then the ID, break an exact tie", () => {
  const older = job("older", "north-stack", { requiredSkills: ["http"], postedOn: "2026-12-01" });
  const newer = job("newer", "atlas-labs", { requiredSkills: ["http"], postedOn: "2026-12-21" });
  expect(ids([match(older, history(older, 8)), match(newer, history(newer, 3))])).toEqual(["newer", "older"]);
  const twin = job("twin", "cedar-tech", { requiredSkills: ["http"], postedOn: "2026-12-21" });
  expect(ids([match(twin), match(newer)], true)).toEqual(["newer", "twin"]);
});

test("the same input always gives the same order", () => {
  expect(ids(example().toReversed())).toEqual(ids(example()));
});

test("expired roles and the other engagement type are never returned; the last day still counts", () => {
  expect(match(job("closed", "atlas-labs", { requiredSkills: ["http"], expiresOn: "2026-12-21" }))).toBeNull();
  expect(match(job("job", "atlas-labs", { requiredSkills: ["http"], engagement: "job" }))).toBeNull();
  expect(match(job("last-day", "atlas-labs", { requiredSkills: ["http"], expiresOn: today }))?.eligibility).toBe("eligible");
});

test("PROD-14 a study condition changes neither the list, the score nor the order", () => {
  const asks = (educationText: string | null) => example().map((m) => match({ ...m!.job, educationText }, m!.placement));
  expect(asks("Bac+5 required")).toEqual(example().map((m) => ({ ...m, job: { ...m!.job, educationText: "Bac+5 required" } })));
  expect(ids(asks("Bac+5 required"))).toEqual(ids(asks(null)));
  const [first, ...rest] = example();
  expect(ids([match({ ...first!.job, educationText: "Bac+5 required" }, first!.placement), ...rest])).toEqual(ids(example()));
});

test("a listing with no detail stays out of the ranked list", () => {
  const vague = job("vague", "cedar-tech", {});
  expect(match(vague)?.insufficientDetail).toBe(true);
  expect(ids([match(vague), ...example()])).toEqual(["atlas-backend", "cedar-api", "north-backend", "vague"]);
});

test("preferences: a value the listing leaves out is not met, and remoteOk widens the city", () => {
  const prefs = { ...student.preferences, startFrom: "2027-02-01" };
  const pay = (j: Job) => scorePreferences(j, { ...prefs, startFrom: null });
  expect(pay(job("hidden-pay", "atlas-labs", { monthlyMad: null }))).toBe(0.5);
  expect(pay(job("lowercase", "atlas-labs", { city: " casablanca " }))).toBe(1);
  const remote = job("remote", "atlas-labs", { city: null, remote: "morocco-only" });
  expect(pay(remote)).toBe(0.5);
  expect(scorePreferences(remote, { ...prefs, startFrom: null, remoteOk: true })).toBe(1);
  expect(scorePreferences(job("starts", "atlas-labs", { startsOn: "2027-03-01" }), prefs)).toBe(1);
  expect(scorePreferences(job("too-early", "atlas-labs", { startsOn: "2027-01-15" }), prefs)).toBeCloseTo(2 / 3);
  expect(scorePreferences(atlas, { ...prefs, cities: [], startFrom: null, minMonthlyMad: null })).toBeNull();
});

test("history from another company or field is refused", () => {
  expect(() => match(atlas, history(cedar, 3))).toThrow(AppError);
  expect(() => match(atlas, { visible: true, companyId: "atlas-labs", field: "devops", count: 5 })).toThrow(AppError);
});

// The numbers and the order docs/demo.md promises. If scoring changes, this fails before the rehearsal does.
test("the demo: Cedar 71.7 leads Atlas 70, and a third student at Atlas turns it around", () => {
  const demo: Student = { ...student, evidence: ["docker", "http", "rest-api"].map((skill) => evidence(skill)),
    preferences: { engagement: "internship", cities: ["Rabat"], remoteOk: false, startFrom: "2027-02-10", minMonthlyMad: null } };
  const a = job("demo-atlas", "atlas-labs", { requiredSkills: ["http", "docker", "sql"], tasks: ["http", "api-endpoints", "database-queries"], startsOn: "2027-02-01" });
  const c = job("demo-cedar", "cedar-tech", { requiredSkills: ["http", "rest-api", "sql"], tasks: ["api-endpoints", "auth", "testing"], city: "Rabat", startsOn: "2027-02-15" });
  const [atlas, cedar] = [match(a, noHistory(a), demo)!, match(c, noHistory(c), demo)!];
  expect([atlas.fit, cedar.fit]).toEqual([70, 71.7]);
  expect(ids([atlas, cedar])).toEqual(["demo-cedar", "demo-atlas"]);
  expect(ids([match(a, history(a, 3), demo), cedar])).toEqual(["demo-atlas", "demo-cedar"]);
});
