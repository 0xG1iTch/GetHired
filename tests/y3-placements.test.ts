// Y3. Who counts is decided in Postgres and tested in supabase/checks/access.sql. This covers the app side.
import { beforeEach, expect, test, vi } from "vitest";
import { matches, viewer } from "@/fixtures/demo";
import { community } from "@/services/community";
import { evidence } from "@/services/evidence";
import { getSessionClient } from "@/services/identity/client";
import { listJobs } from "@/services/jobs";
import { matching } from "@/services/matching";
import { getPreferences } from "@/services/preferences";
vi.mock("@/services/identity/client", () => ({ getSessionClient: vi.fn() }));
vi.mock("@/services/jobs", async original => ({ ...await original<typeof import("@/services/jobs")>(), listJobs: vi.fn() }));
vi.mock("@/services/preferences", () => ({ getPreferences: vi.fn() }));
vi.mock("@/services/evidence", () => ({ evidence: { listEvidence: vi.fn() } }));

const rpc = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  rpc.mockResolvedValue({ data: [{ company_id: "real-co", contributors: 3 }], error: null });
  vi.mocked(getSessionClient).mockResolvedValue({ rpc } as never);
  vi.mocked(getPreferences).mockResolvedValue({ pathId: "backend", preferences: { engagement: "internship", cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null } });
  vi.mocked(evidence.listEvidence).mockResolvedValue([]);
});

test("Y3 every company asked for gets an answer, and a hidden one carries no number", async () => {
  expect(await community.getPlacementSummaries(["real-co", "small-co"], "backend")).toEqual([
    { visible: true, companyId: "real-co", field: "backend", count: 3 },
    { visible: false, companyId: "small-co", field: "backend" },
  ]);
  expect(await community.getPlacementSummaries([], "backend")).toEqual([]);
  expect(rpc).toHaveBeenCalledOnce();
});
test("Y3 a count below 3 is refused even if the database sent one (ARCH-52)", async () => {
  rpc.mockResolvedValue({ data: [{ company_id: "real-co", contributors: 2 }], error: null });
  await expect(community.getPlacementSummaries(["real-co"], "backend")).rejects.toThrow();
});
test("Y3 real openings follow the real count, and lose it when it is hidden or unavailable", async () => {
  vi.mocked(listJobs).mockResolvedValue([{ ...matches[0].job, companyId: "real-co", isFictional: false }]);
  const placement = async () => (await matching.findOpenings(viewer))[0].placement;
  expect(await placement()).toMatchObject({ visible: true, count: 3 });
  rpc.mockResolvedValue({ data: [], error: null });
  expect(await placement()).toEqual({ visible: false, companyId: "real-co", field: matches[0].job.field });
  rpc.mockResolvedValue({ data: null, error: { code: "XX000" } });
  expect(await placement()).toEqual({ visible: false, companyId: "real-co", field: matches[0].job.field });
});
