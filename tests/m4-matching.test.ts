import { beforeEach, expect, test, vi } from "vitest";
import { matching } from "@/services/matching";
import { evidence } from "@/services/evidence";
import { listJobs, canReadJob, parseJobRow } from "@/services/jobs";
import { getPreferences } from "@/services/preferences";
import { viewer, matches } from "@/fixtures/demo";
import { SourcePolicy } from "@/lib/contracts";
vi.mock("@/services/jobs", async original => ({ ...await original<typeof import("@/services/jobs")>(), listJobs: vi.fn() }));
vi.mock("@/services/preferences", () => ({ getPreferences: vi.fn() }));
vi.mock("@/services/evidence", () => ({ evidence: { listEvidence: vi.fn() } }));
const preferences = { engagement: "internship" as const, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null };
beforeEach(() => {
  vi.mocked(listJobs).mockResolvedValue(matches.map(m => m.job));
  vi.mocked(getPreferences).mockResolvedValue({ pathId: "backend", preferences });
  vi.mocked(evidence.listEvidence).mockResolvedValue([{ id: "ev", projectId: "p", skill: "http", claim: "Built HTTP", sourceRef: "student-reported", status: "confirmed" }]);
});
test("M4/M3 saved evidence changes live fit and detail; rejecting HTTP removes its support", async () => {
  const before = await matching.explainMatch(viewer, "atlas-backend");
  vi.mocked(evidence.listEvidence).mockResolvedValue([{ id: "ev", projectId: "p", skill: "http", claim: "Built HTTP", sourceRef: "student-reported", status: "rejected" }]);
  const after = await matching.explainMatch(viewer, "atlas-backend");
  expect(before.fit).toBeGreaterThan(after.fit); expect(after.met).toEqual([]); expect(after.missing).toContain("http");
});
test("M4 chosen engagement filters the live shortlist; unavailable ID fails closed", async () => {
  vi.mocked(getPreferences).mockResolvedValue({ pathId: "systems", preferences: { ...preferences, engagement: "job" } });
  expect(await matching.findOpenings(viewer)).toEqual([]);
  await expect(matching.explainMatch(viewer, "atlas-backend")).rejects.toMatchObject({ code: "not-found" });
});
test("live listings never borrow fictional community history", async () => {
  vi.mocked(listJobs).mockResolvedValue(matches.map(m => ({ ...m.job, isFictional: false })));
  expect((await matching.findOpenings(viewer)).every(m => !m.placement.visible && !("count" in m.placement))).toBe(true);
});
const policy = SourcePolicy.parse({ id: "demo-catalogue", name: "Fictional", scope: "morocco", allow: { retrieve: true, display: true, store: true, rank: true, sendToModel: false }, permissionRef: "fixture", attribution: "fixture", reviewedOn: "2026-12-23", retentionDays: 30, isFictional: true });
test("A5 read policy denies missing permission, old data, expired jobs, geography and forged 42 access", () => {
  const job = matches[0].job;
  expect(canReadJob(job, policy, false, "2026-12-23")).toBe(true);
  for (const capability of ["retrieve", "display", "store", "rank"] as const) expect(canReadJob(job, { ...policy, allow: { ...policy.allow, [capability]: false } }, false)).toBe(false);
  expect(canReadJob(job, undefined, true)).toBe(false);
  expect(canReadJob({ ...job, country: null }, policy, false)).toBe(false);
  expect(canReadJob(job, { ...policy, scope: "42" }, false)).toBe(false);
  expect(canReadJob(job, policy, false, "2027-03-01")).toBe(false);
  expect(canReadJob({ ...job, expiresOn: "2026-12-20" }, policy, false)).toBe(false);
});

test("A5 PostgREST timestamps with a UTC offset parse into the shared job contract", () => {
  const job = matches[0].job;
  const row = Object.fromEntries(Object.entries(job).map(([key, value]) => [
    key.replace(/[A-Z]/g, letter => "_" + letter.toLowerCase()), value,
  ]));
  expect(parseJobRow({ ...row, last_checked_at: "2026-12-22T12:00:00+00:00" }).lastCheckedAt).toBe("2026-12-22T12:00:00.000Z");
});
