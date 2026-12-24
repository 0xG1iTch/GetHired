import { beforeEach, expect, test, vi } from "vitest";
import { companies, viewer } from "@/fixtures/demo";
import { findCompany } from "@/lib/experience";
import { deleteExperience, listMyExperiences, placeForStory, saveExperience } from "@/services/experiences";
import { deleteAccount } from "@/services/account";
import { importClient } from "@/services/identity/admin";
import { requireIdentitySession } from "@/services/identity/session";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));

const companyRows = companies.map(c => ({ id: c.id, name: c.name, is_fictional: true, company_aliases: c.aliases.map(alias => ({ alias })) }));
const insert = vi.fn<(row: Record<string, unknown>) => Promise<{ error: { code: string } | null }>>();
const createCompany = vi.fn<(row: Record<string, unknown>) => Promise<{ error: null }>>(async () => ({ error: null }));
const removeCompany = vi.fn(async () => ({ error: null }));
const eq = vi.fn();
const waiting = vi.fn(async () => ({ count: 0, error: null }));
beforeEach(() => {
  vi.clearAllMocks();
  insert.mockResolvedValue({ error: null });
  const none = { order: () => ({ order: async () => ({ data: [], error: null }) }) };
  eq.mockReturnValue(none);
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: (table: string) =>
    table === "companies" ? { select: () => ({ order: async () => ({ data: companyRows, error: null }), eq: waiting }) } : { insert, select: () => ({ eq }) } } } as never);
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
  const id = await saveExperience(viewer, { ...work, companyName: "atlas" });
  expect(insert.mock.calls[0][0].id).toBe(id);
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
test("Y2 deleting takes only the student's own record, then a company nobody else can see (UX-26)", async () => {
  const filters: unknown[][] = [], gone = { data: { company_id: "suggested-x" } as { company_id: string } | null, error: null };
  const mine = { eq: (...f: unknown[]) => { filters.push(f); return mine; }, select: () => ({ maybeSingle: async () => gone }) };
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: () => ({ delete: () => mine }) } } as never);
  const company = { eq: vi.fn(() => company) }; vi.mocked(importClient).mockReturnValue({ from: () => ({ delete: () => company }) } as never);
  const id = "00000000-0000-4000-8000-0000000000e1";
  await deleteExperience(viewer, id);
  expect(filters).toEqual([["id", id], ["user_id", viewer.userId]]);
  expect(company.eq.mock.calls).toEqual([["id", "suggested-x"], ["reviewed", false]]);
  gone.data = null; company.eq.mockClear();
  await deleteExperience(viewer, id); await deleteExperience(viewer, "not-an-id");
  expect(company.eq).not.toHaveBeenCalled();
});
test("Y2 a student with 10 new companies waiting can't add another", async () => {
  waiting.mockResolvedValue({ count: 10, error: null });
  await expect(saveExperience(viewer, { ...work, companyName: "Eleventh", confirmedCompanyId: null })).rejects.toThrow("10 new companies");
  expect(createCompany).not.toHaveBeenCalled(); expect(insert).not.toHaveBeenCalled();
});
test("Deleting an account removes the user first, then only companies nobody confirmed", async () => {
  const steps: unknown[] = [], signOut = vi.fn(), company = { eq: (...f: unknown[]) => { steps.push(f); return company; } };
  const deleteUser = vi.fn(async (id: string): Promise<{ error: object | null }> => { steps.push(id); return { error: null }; });
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { auth: { signOut }, from: () => ({ select: () => ({ eq: async () => ({ data: [{ company_id: "x" }, { company_id: "x" }], error: null }) }) }) } } as never);
  vi.mocked(importClient).mockReturnValue({ auth: { admin: { deleteUser } }, from: () => ({ delete: () => company }) } as never);
  await deleteAccount(viewer);
  expect(steps).toEqual([viewer.userId, ["id", "x"], ["reviewed", false]]);
  expect(signOut).toHaveBeenCalledOnce();
  steps.length = 0; signOut.mockClear(); deleteUser.mockResolvedValue({ error: {} });
  await expect(deleteAccount(viewer)).rejects.toThrow("Could not delete your account");
  expect(steps).toEqual([]); expect(signOut).not.toHaveBeenCalled();
});
test("Y4 a story hangs on a private record: an application never becomes work, and consent is never sent (UX-16, PROD-02)", async () => {
  const place = { toldBy: "me", companyName: "Atlas Labs", confirmedCompanyId: "atlas-labs", field: "backend", engagement: "internship", year: 2026, outcome: "rejected" };
  expect((await placeForStory(viewer, { ...place, kind: "application" })).isNew).toBe(true);
  expect(insert.mock.calls[0][0]).toMatchObject({ started_work: false, outcome: "rejected", stage_reached: null });
  expect(insert.mock.calls[0][0]).not.toHaveProperty("aggregate_consent");
  await expect(placeForStory(viewer, { ...place, kind: "application", outcome: "started" })).rejects.toMatchObject({ code: "invalid" });
});
test("Y4 a friend's place or something heard is saved as second-hand, never as started work, and never asks for an outcome (PROD-03)", async () => {
  const place = { companyName: "Atlas Labs", confirmedCompanyId: "atlas-labs", field: "backend", engagement: "internship", year: 2026, outcome: "" };
  for (const toldBy of ["friend", "heard"]) {
    insert.mockClear();
    await placeForStory(viewer, { ...place, toldBy, kind: "work" });
    expect(insert.mock.calls[0][0]).toMatchObject({ told_by: toldBy, kind: "work", started_work: false, outcome: "pending" });
  }
  await expect(placeForStory(viewer, { ...place, toldBy: "stranger", kind: "work" })).rejects.toMatchObject({ code: "invalid" });
});
