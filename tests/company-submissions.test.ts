// A student adds a company we don't have: theirs at once, public only after a reviewer (ARCH-E6).
import { beforeEach, expect, test, vi } from "vitest";
import { viewer } from "@/fixtures/demo";

const { session, admin, calls } = vi.hoisted(() => ({ session: vi.fn(), admin: vi.fn(), calls: [] as [string, string, unknown][] }));
vi.mock("@/services/identity/session", async (original) => ({ ...(await original<typeof import("@/services/identity/session")>()), requireIdentitySession: session }));
vi.mock("@/services/identity/admin", () => ({ importClient: admin }));
import { CompanyInput, companyFields, reviewCompany, submitCompany } from "@/services/companies";

const rows = { companies: [{ id: "ocp", name: "OCP Group", is_fictional: false, company_aliases: [{ alias: "ocp" }] }, { id: "acme", name: "Acme", is_fictional: false, company_aliases: [] }],
  cards: [{ id: "acme", name: "Acme", website: "https://acme.example", careers_url: null, sector: "IT services", about: "Builds things.", cities: [], logo: null, hires: ["morocco"], country: null, apply_email: null, facts_checked_on: "2026-12-23" }] };
let today = 0, failing = false;
const rpc = vi.fn<(name: string, input: unknown) => Promise<{ error: { code: string } | null }>>(async () => ({ error: null }));
/** A tiny stand-in for the query builder: every filter returns itself, and awaiting it gives the rows. */
function query(data: unknown, count = 0) {
  const q: Record<string, unknown> = { then: (done: (value: unknown) => unknown) => Promise.resolve({ data, count, error: null }).then(done) };
  for (const name of ["order", "in", "not", "eq", "gte", "neq"]) q[name] = () => q;
  return q;
}
beforeEach(() => {
  calls.length = 0; today = 0; failing = false; rpc.mockClear();
  session.mockResolvedValue({ user: { id: viewer.userId }, client: { rpc, from: (table: string) => ({ select: (columns: string) => table === "company_submissions" ? query([], today)
    : columns.includes("facts_checked_on") ? { in: (_: string, ids: string[]) => query(rows.cards.filter((c) => ids.includes(c.id))) } : query(rows.companies) }) } });
  admin.mockReturnValue({ from: (table: string) => ({ insert: async (row: unknown) => { calls.push(["insert", table, row]); return { error: failing && table === "company_submissions" ? { code: "XX" } : null }; },
    delete: () => { calls.push(["delete", table, null]); return query(null); } }) });
});
const facts = { name: "New Startup", website: "https://new.example", careersUrl: "", sector: "Software and startups", about: "Builds an app for farmers.", cities: ["Rabat", "Rabat"], logo: "", hires: ["morocco", "remote", "remote"], country: "", applyEmail: "" };

test("a new company is saved unconfirmed, with its owner, and repeats of a city go", async () => {
  const { companyId, known } = await submitCompany(viewer, facts);
  expect(known).toBe(false);
  expect(calls).toEqual([["insert", "companies", expect.objectContaining({ id: companyId, name: "New Startup", reviewed: false, careers_url: null, cities: ["Rabat"], hires: ["morocco", "remote"], logo: null, country: null, apply_email: null })],
    ["insert", "company_submissions", { company_id: companyId, user_id: viewer.userId }]]);
});

test("a company we know in detail opens instead of being copied, and a name we know can still get its facts", async () => {
  expect(await submitCompany(viewer, { ...facts, name: " acme " })).toEqual({ companyId: "acme", known: true });
  expect(calls).toEqual([]);
  expect((await submitCompany(viewer, { ...facts, name: "ocp" })).known).toBe(false);
});

test("bad links, a sixth company in a day and a half-saved one are all refused cleanly", async () => {
  for (const wrong of [{ website: "http://new.example" }, { website: "javascript:alert(1)" }, { careersUrl: "https://me:secret@new.example" }, { name: "x" }, { about: "abc" }, { reviewed: true }, { hires: ["morocco", "abroad"] }, { applyEmail: "firstname.lastname@new.example" }, { logo: "https://new.example/logo.png" }, { logo: "data:image/png;base64,PHN2Zz4=" }])
    expect(CompanyInput.safeParse({ ...facts, ...wrong }).success, JSON.stringify(wrong)).toBe(false);
  today = 5;
  await expect(submitCompany(viewer, facts)).rejects.toMatchObject({ code: "invalid" });
  expect(calls).toEqual([]);
  today = 0; failing = true;
  await expect(submitCompany(viewer, facts)).rejects.toBeDefined();
  expect(calls.at(-1)).toEqual(["delete", "companies", null]);
});

test("a reviewer publishes only checked facts, and a refusal sends one of the known reasons", async () => {
  await reviewCompany(viewer, "suggested-1", "New Startup", facts);
  expect(rpc).toHaveBeenLastCalledWith("review_company", expect.objectContaining({ approved_name: "New Startup", facts: expect.objectContaining({ website: "https://new.example", careers_url: null }), why: null }));
  await reviewCompany(viewer, "suggested-1", "New Startup", { ...facts, website: "", about: "" });
  expect(rpc).toHaveBeenLastCalledWith("review_company", expect.objectContaining({ facts: null })); // a bare name is never "checked"
  await reviewCompany(viewer, "suggested-1", null, facts, "It isn't a company");
  expect(rpc).toHaveBeenLastCalledWith("review_company", expect.objectContaining({ approved_name: null, facts: null, why: "It isn't a company" }));
  await reviewCompany(viewer, "suggested-1", null, facts, "anything I like");
  expect(rpc).toHaveBeenLastCalledWith("review_company", expect.objectContaining({ why: null }));
});

test("the form sends cities as one field", () => {
  const form = new FormData(); form.set("name", " A "); form.set("cities", "Rabat, Salé, ");
  expect(companyFields(form)).toMatchObject({ name: "A", website: "", cities: ["Rabat", "Salé"] });
});
