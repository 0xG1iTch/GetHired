// UX-99: the market over time is counted, never guessed.
import { expect, test } from "vitest";
import { countMarket, daysBefore, moves, posted } from "@/lib/market";
import { saveMarketDay } from "@/services/market";

const job = (over: object = {}) => ({ title: "Backend intern", field: "backend" as const, engagement: "internship" as const, requiredSkills: ["sql", "docker"], tasks: ["docker"], postedOn: "2026-12-24", city: "Rabat", ...over });
test("a skill counts once per offer, and an offer without a city adds none", () => {
  const counts = countMarket([job(), job({ city: null, requiredSkills: ["sql"], tasks: [], engagement: "job" })]);
  expect(counts).toEqual(expect.arrayContaining([{ kind: "all", what: "live", offers: 2 }, { kind: "skill", what: "docker", offers: 1 }, { kind: "skill", what: "sql", offers: 2 }, { kind: "city", what: "Rabat", offers: 1 }, { kind: "type", what: "job", offers: 1 }]));
  expect(countMarket([])).toEqual([]);
});
test("moves name what went up, down or away, and nothing that stayed", () => {
  const then = countMarket([job(), job({ requiredSkills: ["rust"], tasks: [] })]), now = countMarket([job(), job(), job()]);
  expect(moves(now, then, "skill")).toEqual([{ what: "docker", offers: 3, by: 2 }, { what: "sql", offers: 3, by: 2 }, { what: "rust", offers: 0, by: -1 }]);
  expect(moves(now, now, "skill")).toEqual([]);
});
test("columns end today, touch each other and never overlap", () => {
  const all = [job(), job({ postedOn: "2026-12-18" }), job({ postedOn: "2026-12-17" }), job({ postedOn: "2020-01-01" })], weeks = posted(all, "week", "2026-12-24");
  expect(weeks).toHaveLength(8); expect(weeks.at(-1)).toEqual({ from: "2026-12-18", to: "2026-12-24", offers: 2 }); expect(weeks.at(-2)).toEqual({ from: "2026-12-11", to: "2026-12-17", offers: 1 });
  for (const by of ["day", "week", "month"] as const) posted(all, by, "2026-12-24").forEach((c, i, list) => { if (i) expect(c.from).toBe(daysBefore(list[i - 1].to, -1)); });
});
test("the saved day leaves out what the page hides: offers of 42, closed ones, and those not checked for a month", async () => {
  const row = (over: object = {}) => ({ id: "1", source_id: "open", external_id: "1", company_id: "acme", title: "Backend intern", field: "backend", engagement: "internship", city: "Rabat", country: "MA", remote: "no", required_skills: ["sql"], preferred_skills: [], tasks: [], education_text: null, monthly_mad: null, starts_on: null, posted_on: "2026-12-20", expires_on: null, last_checked_at: "2026-12-24T10:00:00Z", apply_url: "https://example.com/1", is_fictional: false, hidden: false, ...over });
  const source = (over: object = {}) => ({ id: "open", name: "Open", scope: "morocco", allow_retrieve: true, allow_display: true, allow_store: true, allow_rank: true, allow_send_to_model: false, permission_ref: "test", attribution: "Test", reviewed_on: "2026-12-01", retention_days: 30, is_fictional: false, ...over });
  const did: unknown[] = [], tables: Record<string, unknown[]> = { jobs: [row(), row({ id: "2", source_id: "42" }), row({ id: "3", expires_on: "2026-12-23" }), row({ id: "4", last_checked_at: "2026-11-01T10:00:00Z" })], sources: [source(), source({ id: "42", scope: "42" })] };
  const admin = { rpc: async (...a: unknown[]) => { did.push(a); return { error: null }; }, from: (table: string) => { const q: Record<string, unknown> = { then: (done: (r: object) => void) => done({ data: tables[table], error: null }) }; for (const f of ["select", "eq", "neq", "order", "limit"]) q[f] = () => q; return q; } };
  await saveMarketDay(admin as never, "2026-12-24");
  expect(did).toEqual([["save_market_day", { the_day: "2026-12-24", counts: expect.arrayContaining([{ kind: "all", what: "live", offers: 1 }, { kind: "skill", what: "sql", offers: 1 }]) }]]);
});
