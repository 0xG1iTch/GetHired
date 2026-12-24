import { expect, test } from "vitest";
import jobs from "@/fixtures/jobs.json";
import { experienceText } from "@/lib/fit";
import { yearsOfWork } from "@/lib/experience";
import { asks, isBroad, rising, rolesAsked } from "@/lib/market";
import type { Evidence, Job } from "@/lib/contracts";
import { improvements, matchJob } from "@/services/ranking";

const offer = (title: string, requiredSkills: string[], postedOn = "2026-12-20") => ({ title, field: "backend" as const, requiredSkills, tasks: [], postedOn, engagement: "job" as const });
test("skills are counted once per offer, the most asked first", () => {
  expect(asks([offer("Java developer", ["java", "sql"]), { ...offer("Java developer", ["java"]), tasks: ["java", "docker"] }])).toEqual([{ skill: "java", offers: 2 }, { skill: "docker", offers: 1 }, { skill: "sql", offers: 1 }]);
});
test("a consulting firm is told apart from a company with one stack", () => {
  const firm = [offer("Backend developer", []), offer("Data engineer", []), offer("DevOps engineer", []), offer("QA engineer", [])];
  expect(isBroad(firm)).toBe(true);
  expect(rolesAsked(firm)).toHaveLength(4);
  expect(isBroad([offer("Backend developer", []), offer("Java developer", []), offer("Backend developer", []), offer("QA engineer", []), offer("Data engineer", [])])).toBe(false);
});
test("a trend needs enough offers on both sides", () => {
  const old = Array.from({ length: 10 }, () => offer("Backend developer", ["java"], "2026-10-01")), fresh = Array.from({ length: 10 }, (_, i) => offer("Backend developer", i < 5 ? ["java", "docker"] : ["java"]));
  expect(rising([...old, ...fresh], "2026-12-24")).toEqual([{ skill: "docker", offers: 5 }]);
  expect(rising([...old, ...fresh.slice(0, 4)], "2026-12-24")).toEqual([]);
});

const job = { ...(jobs as unknown as Job[])[0], requiredSkills: ["docker", "sql"], tasks: [] };
const student = (years?: number) => ({ path: null, evidence: [{ id: "e", projectId: "p", skill: "docker", claim: "", sourceRef: "", status: "confirmed" }, { id: "f", projectId: "p", skill: "sql", claim: "", sourceRef: "", status: "confirmed" }] as Evidence[],
  preferences: { engagement: job.engagement, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null }, years });
const fit = (minYears: number | null, years?: number) => matchJob({ ...job, minYears }, student(years), { visible: false, companyId: job.companyId, field: job.field }, "2026-01-01")!;
test("experience is a ceiling: skills can't buy back years, and an offer that asks for none keeps its score", () => {
  expect([fit(null, 0).fit, fit(1, 1).fit, fit(1, 0).fit, fit(2, 0).fit, fit(3, 0).fit, fit(5, 2.5).fit]).toEqual([95, 95, 80, 60, 40, 40]);
  expect(fit(3).fit).toBe(95); // years unknown: never held back by a guess
  expect(fit(null, 0).experience).toBeUndefined();
  expect(experienceText(fit(3, 0.5))).toBe("It asks for 3 years of experience and we count 0.5 years for you, so this score stops at 40.");
  expect(experienceText(fit(1, 2))).toContain("yours covers it");
});
test("a new skill never promises more than the ceiling", () => {
  const match = matchJob({ ...job, minYears: 3, requiredSkills: ["docker", "kubernetes"] }, student(0), { visible: false, companyId: job.companyId, field: job.field }, "2026-01-01")!;
  expect(improvements(match, student(0)).every((step) => step.fit <= 40)).toBe(true);
});
test("an internship counts half a year, a current job its age, an application nothing", () => {
  const row = { startedWork: true, currentlyWorking: false, year: 2024 };
  expect(yearsOfWork([{ ...row, engagement: "internship" }, { ...row, engagement: "job" }, { ...row, engagement: "job", currentlyWorking: true }, { ...row, engagement: "job", startedWork: false }], 2026)).toBe(3.5);
});
