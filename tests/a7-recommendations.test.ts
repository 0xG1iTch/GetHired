// Owner: Aymane. Tailored advice on the real 14-job demo catalogue.
import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import catalogue from "@/fixtures/jobs.json";
import { viewer } from "@/fixtures/demo";
import type { Evidence, Preferences } from "@/lib/contracts";
import { community } from "@/services/community";
import { careerPaths } from "@/services/paths";
import { matchJob, nextSkills, rankMatches, type Student } from "@/services/ranking";
import { companiesForViewer } from "@/services/recommendations";
import { importCatalogue } from "@/sources/catalogue";

const today = "2026-12-23";
const jobs = importCatalogue(catalogue, { today }).accepted;
const preferences: Preferences = { engagement: "internship", cities: ["Casablanca"], remoteOk: true, startFrom: null, minMonthlyMad: null };
const student = (pathId: string | null, skills: string[]): Student => ({
  path: careerPaths.find((p) => p.id === pathId) ?? null,
  evidence: skills.map((skill): Evidence => ({ id: `ev-${skill}`, projectId: "p", skill, claim: "Built it", sourceRef: "student-reported", status: "confirmed" })),
  preferences,
});
const rank = (s: Student) =>
  rankMatches(jobs.flatMap((job) => matchJob(job, s, { visible: false, companyId: job.companyId, field: job.field }, today) ?? []));

test("the best next skill depends on the student", () => {
  const backend = student("backend", ["http", "docker"]), withApi = student("backend", ["http", "docker", "rest-api"]);
  const frontend = student("frontend", ["typescript", "react"]);
  expect(nextSkills(rank(backend), backend)[0].skill).toBe("rest-api"); // it also shows API endpoints, so it adds the most
  expect(nextSkills(rank(withApi), withApi)[0].skill).toBe("sql"); // the demo account
  expect(nextSkills(rank(frontend), frontend).map((n) => n.skill)).not.toContain("sql");
});

test("advice names only listings that ask for the skill, and never one already confirmed", () => {
  const s = student("backend", ["http", "docker"]);
  for (const next of nextSkills(rank(s), s)) {
    expect(["http", "docker"]).not.toContain(next.skill);
    expect(next.jobIds.length).toBeGreaterThan(0);
    for (const id of next.jobIds) {
      const job = jobs.find((j) => j.id === id)!;
      expect([...job.requiredSkills, ...job.tasks]).toContain(next.skill);
    }
  }
});

test("an SAP offer is close to the backend path, not the same, and SAP is never the first thing to learn", () => {
  const s = student("backend", ["http", "docker"]), base = jobs.find((j) => j.field === "backend" && j.engagement === "internship")!;
  const sap = [1, 2, 3].map((n) => ({ ...base, id: `sap-${n}`, title: "Consultant SAP fonctionnel", requiredSkills: ["sap"], tasks: [] }));
  const matches = [...sap, base].flatMap((job) => matchJob(job, s, { visible: false, companyId: job.companyId, field: job.field }, today) ?? []);
  expect(matches.map((m) => m.parts.path)).toEqual([0.5, 0.5, 0.5, 1]);
  expect(nextSkills(rankMatches(matches), s)[0].skill).not.toBe("sap");
});

test("confirming the advice really raises the best fit", () => {
  const before = student("backend", ["http", "docker"]);
  const after = student("backend", ["http", "docker", nextSkills(rank(before), before)[0].skill]);
  expect(rank(after)[0].fit).toBeGreaterThan(rank(before)[0].fit);
});

test("an unconfirmed skill changes nothing, and no openings means no advice", () => {
  const s = student("backend", ["http", "docker"]);
  const proposed: Student = { ...s, evidence: [...s.evidence, { ...s.evidence[0], id: "ev-sql", skill: "sql", status: "proposed" }] };
  expect(nextSkills(rank(proposed), proposed)).toEqual(nextSkills(rank(s), s));
  expect(nextSkills([], s)).toEqual([]);
});

test("companies keep the job list's order, count each opening once and carry no score of their own", async () => {
  vi.spyOn(community, "getCompany").mockImplementation(async (_v, id) => ({ id, name: id, aliases: [], isFictional: true }));
  const matches = rank(student("backend", ["http", "docker"]));
  const companies = await companiesForViewer(viewer, matches);
  expect(companies.map((c) => c.company.id)).toEqual([...new Set(matches.map((m) => m.job.companyId))]);
  expect(companies.flatMap((c) => c.matches)).toHaveLength(matches.length);
  expect(companies[0].matches[0]).toBe(matches[0]);
  expect(Object.keys(companies[0]).sort()).toEqual(["company", "matches"]);
});

test("the demo catalogue migration holds the same jobs as fixtures/jobs.json", () => {
  const sql = readFileSync("supabase/migrations/20261223120000_demo_catalogue.sql", "utf8");
  for (const job of catalogue.jobs) expect(sql).toContain(`('${job.id}', '${job.sourceId}', '${job.companyId}', '${job.title}'`);
});
