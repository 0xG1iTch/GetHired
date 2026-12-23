import { beforeEach, expect, test, vi } from "vitest";
import { companies, viewer } from "@/fixtures/demo";
import { findCompany } from "@/lib/experience";
import { listMyExperiences, saveExperience } from "@/services/experiences";
import { importClient } from "@/services/identity/admin";
import { requireIdentitySession } from "@/services/identity/session";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));

const companyRows = companies.map(c => ({ id: c.id, name: c.name, is_fictional: true, company_aliases: c.aliases.map(alias => ({ alias })) }));
const insert = vi.fn<(row: Record<string, unknown>) => Promise<{ error: { code: string } | null }>>();
const createCompany = vi.fn<(row: Record<string, unknown>) => Promise<{ error: null }>>(async () => ({ error: null }));
const removeCompany = vi.fn(async () => ({ error: null }));
const eq = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  insert.mockResolvedValue({ error: null });
  const none = { order: () => ({ order: async () => ({ data: [], error: null }) }) };
  eq.mockReturnValue(none);
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: (table: string) =>
    table === "companies" ? { select: () => ({ order: async () => ({ data: companyRows, error: null }) }) } : { insert, select: () => ({ eq }) } } } as never);
  vi.mocked(importClient).mockReturnValue({ from: () => ({ insert: createCompany, delete: () => ({ eq: removeCompany }) }) } as never);
});

const shared = { companyName: "Atlas Labs", confirmedCompanyId: "atlas-labs", field: "backend", engagement: "internship", roleTitle: "Backend intern", year: 2026 };
const work = { ...shared, kind: "work", startedWork: true, currentlyWorking: false };
const application = { ...shared, kind: "application", stageReached: "Interview", outcome: "rejected" };

test("Y2 a name or alias finds the company whatever the case and spaces; a near miss doesn't", () => {
  expect(findCompany("  ATLAS   labs ", companies)?.id).toBe("atlas-labs");
  expect(findCompany("atlas", companies)?.id).toBe("atlas-labs");
  expect(findCompany("Atlas Lab", companies)).toBeUndefined();
});
test("Y2 saves work under the verified owner and never sends consent (PROD-02)", async () => {
  await saveExperience(viewer, { ...work, companyName: "atlas" });
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: viewer.userId, company_id: "atlas-labs", started_work: true, outcome: "started" }));
  expect(insert.mock.calls[0][0]).not.toHaveProperty("aggregate_consent");
  expect(createCompany).not.toHaveBeenCalled();
});
test("Y2 an application never counts as started work (UX-14, UX-16)", async () => {
  await saveExperience(viewer, application);
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ started_work: false, stage_reached: "Interview", outcome: "rejected" }));
  await expect(saveExperience(viewer, { ...application, startedWork: true })).rejects.toMatchObject({ code: "invalid" });
  await expect(saveExperience(viewer, { ...application, outcome: "started" })).rejects.toMatchObject({ code: "invalid" });
  await expect(saveExperience(viewer, { ...work, startedWork: false })).rejects.toMatchObject({ code: "invalid" });
  expect(insert).toHaveBeenCalledTimes(1);
});
test("Y2 the student must confirm the company the server finds (UX-17)", async () => {
  await expect(saveExperience(viewer, { ...work, confirmedCompanyId: null })).rejects.toMatchObject({ code: "invalid" });
  await expect(saveExperience(viewer, { ...work, companyName: "Cedar Tech" })).rejects.toMatchObject({ code: "invalid" });
  expect(insert).not.toHaveBeenCalled(); expect(createCompany).not.toHaveBeenCalled();
});
test("Y2 an unknown company is added unreviewed, and removed again when the record isn't saved", async () => {
  const input = { ...work, companyName: " Fictional Newcomer ", confirmedCompanyId: null };
  await saveExperience(viewer, input);
  const created = createCompany.mock.calls[0][0];
  expect(created).toMatchObject({ name: "Fictional Newcomer", reviewed: false });
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ company_id: created.id }));
  expect(removeCompany).not.toHaveBeenCalled();
  insert.mockResolvedValueOnce({ error: { code: "XX000" } });
  await expect(saveExperience(viewer, input)).rejects.toMatchObject({ code: "provider-unavailable" });
  expect(removeCompany).toHaveBeenCalledOnce();
});
test("Y2 the same experience twice is refused in plain words (ARCH-E18), a future year too", async () => {
  insert.mockResolvedValueOnce({ error: { code: "23505" } });
  await expect(saveExperience(viewer, work)).rejects.toThrow("already saved");
  await expect(saveExperience(viewer, { ...work, year: new Date().getFullYear() + 1 })).rejects.toMatchObject({ code: "invalid" });
});
test("Y2 a forged viewer is refused before any write, and the list is read for the owner only", async () => {
  await listMyExperiences(viewer);
  expect(eq).toHaveBeenCalledWith("user_id", viewer.userId);
  vi.mocked(requireIdentitySession).mockRejectedValue(new Error("forbidden"));
  await expect(saveExperience(viewer, { ...work, companyName: "New Place", confirmedCompanyId: null })).rejects.toThrow("forbidden");
  expect(insert).not.toHaveBeenCalled(); expect(createCompany).not.toHaveBeenCalled();
});
