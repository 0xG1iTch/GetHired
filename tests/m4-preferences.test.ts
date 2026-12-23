import { beforeEach, expect, test, vi } from "vitest";
import { getPreferences, savePreferences } from "@/services/preferences";
import { requireIdentitySession } from "@/services/identity/session";
import { viewer } from "@/fixtures/demo";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
let stored: Record<string, unknown> | null;
const eq = vi.fn();
const upsert = vi.fn(async (row: Record<string, unknown>) => { stored = row; return { error: null }; });
beforeEach(() => {
  vi.clearAllMocks(); stored = null;
  eq.mockImplementation(() => ({ maybeSingle: async () => ({ data: stored, error: null }) }));
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: () => ({ select: () => ({ eq }), upsert }) } } as never);
});
const input = { pathId: "backend", preferences: { engagement: "internship" as const, cities: ["Casablanca"], remoteOk: true, startFrom: "2027-01-01", minMonthlyMad: 3000 } };
test("M4 saves and reads preferences scoped to authenticated user, across fresh calls", async () => {
  await savePreferences(viewer, input); expect(await getPreferences(viewer)).toEqual(input);
  expect(eq).toHaveBeenCalledWith("user_id", viewer.userId);
  expect(stored?.user_id).toBe(viewer.userId);
});
test("M4 defaults to exploring; unknown paths and invalid constraints are refused before writes", async () => {
  expect((await getPreferences(viewer)).pathId).toBeNull();
  await expect(savePreferences(viewer, { ...input, pathId: "invented" })).rejects.toMatchObject({ code: "invalid" });
  await expect(savePreferences(viewer, { ...input, preferences: { ...input.preferences, minMonthlyMad: -1 } })).rejects.toMatchObject({ code: "invalid" });
  expect(upsert).not.toHaveBeenCalled();
});
test("M4 rejects a forged viewer before any write", async () => {
  vi.mocked(requireIdentitySession).mockRejectedValueOnce(new Error("forbidden"));
  await expect(savePreferences(viewer, input)).rejects.toThrow("forbidden"); expect(upsert).not.toHaveBeenCalled();
});
