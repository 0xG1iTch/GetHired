// UX-95: what one use becomes. Nothing that could lead to a student may reach the database.
import { beforeEach, expect, test, vi } from "vitest";
import { viewer as student } from "@/fixtures/demo";
const { saved, found } = vi.hoisted(() => ({ saved: [] as { kind: string; what: string; first: boolean }[], found: { row: null as object | null } }));
vi.mock("@/services/identity/admin", () => ({ importClient: () => { const q: Record<string, unknown> = {}; for (const same of ["select", "eq", "neq"]) q[same] = () => q; q.maybeSingle = async () => ({ data: found.row });
  return { from: () => q, rpc: async (_: string, { items }: { items: typeof saved }) => { saved.push(...items); return { error: null }; } }; } }));
vi.mock("@/services/companies", () => ({ listCompanies: async () => [{ id: "sqli", name: "SQLI", aliases: [], isFictional: false }] }));
import { onceKey, pageOf } from "@/lib/usage";
import { recordUse } from "@/services/usage";

const viewer = { ...student, isReviewer: false }, open = (path: string, query = "") => ({ path, query, first: [true, true, false] });
beforeEach(() => { saved.length = 0; found.row = null; });
const what = () => saved.map((i) => `${i.kind} ${i.what}`);

test("a search is saved as what we know, and any other word only as other", async () => {
  await recordUse(viewer, open("/opportunities", "q=sql+rabat")); expect(what()).toEqual(["visit any page", "page /opportunities", "search skill: sql", "search city: Rabat"]);
  saved.length = 0; await recordUse(viewer, open("/companies", "q=Karim+Someone+0612345678&sector=made+up&city=Rabat")); expect(what()).toEqual(["visit any page", "page /companies", "search other", "filter city: Rabat"]);
  saved.length = 0; await recordUse(viewer, open("/companies", "q=sqli")); expect(what()).toContain("search company: SQLI");
});
test("a person's page is counted without their login, and a private or unknown offer without its id", async () => {
  expect(pageOf("/people/somebody")).toBe("/people/*"); await recordUse(viewer, open("/people/somebody")); expect(JSON.stringify(saved)).not.toContain("somebody");
  saved.length = 0; await recordUse(viewer, open("/opportunities/private-id")); expect(what()).toEqual(["visit any page", "page /opportunities/*"]);
  saved.length = 0; found.row = { id: "public-id" }; await recordUse(viewer, open("/opportunities/public-id")); expect(what()).toContain("offer public-id");
});
test("a reviewer, a page we don't list, an unknown button and broken input count nothing", async () => {
  await recordUse({ ...viewer, isReviewer: true }, open("/cv")); await recordUse(viewer, open("/review")); await recordUse(viewer, { action: "withdraw the story", first: true }); await recordUse(viewer, null); await recordUse(viewer, { ...open("/cv"), user: "x" });
  expect(saved).toEqual([]);
  await recordUse(viewer, { action: "apply", first: true }); expect(saved).toEqual([{ kind: "action", what: "apply", first: true }]);
});
test("one account that says first again and again is one person, and stops counting after 50", async () => {
  for (let i = 0; i < 60; i++) await recordUse({ ...viewer, userId: "00000000-0000-4000-8000-0000000000aa" }, { action: "track", first: true });
  expect(saved).toHaveLength(50); expect(saved.filter((i) => i.first)).toHaveLength(1);
});
test("tabs of one company and several searches in a day are one person", () => {
  expect(onceKey("/companies/*", "/companies/acme", "tab=stories")).toBe(onceKey("/companies/*", "/companies/acme", ""));
  expect(onceKey("/companies", "/companies", "q=react")).toBe(onceKey("/opportunities", "/opportunities", "q=react+intern"));
  expect(onceKey("/companies", "/companies", "")).toBeNull();
});
