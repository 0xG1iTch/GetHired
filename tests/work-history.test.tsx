import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { People1337 } from "@/components/companies/people";
import { CareerChange } from "@/lib/career";
import { historyOf } from "@/lib/experience";

const saved: unknown[] = [];
vi.mock("@/services/identity/session", async (real) => ({ ...await real<object>(), requireIdentitySession: async () => ({ user: { id: "me" }, client: { from: () => { const query = { update: (row: unknown) => { saved.push(row); return query; }, eq: () => query, select: () => query, maybeSingle: async () => ({ data: { id: "x" }, error: null }) }; return query; } } }) }));
const { changeCareer } = await import("@/services/career-actions");

const page = (history: ReturnType<typeof historyOf> | null) => renderToStaticMarkup(<People1337 company="Acme" isFictional={false} placements={[]} stories={0} href="#stories" history={history} />).replace(/<[^>]+>/g, "");

test("UX-98: a company page says how many worked there, when and as what, and a small group says nothing", () => {
  const seen = page(historyOf([{ part: "all", what: null, people: 7 }, { part: "type", what: "internship", people: null }, { part: "year", what: "2025", people: null }, { part: "year", what: "2026", people: null }]));
  expect(seen).toContain("7students from 1337 worked here in the last 3 years"); expect(seen).toContain("Started in 2025 and 2026, as interns."); expect(seen).not.toContain("Limited shared history");
  for (const none of [null, historyOf(null), historyOf([])]) { expect(page(none)).toContain("Limited shared history"); expect(page(none)).not.toMatch(/Started in|\b0\b/); }
});
test("UX-98: each switch gives one yes, and the button under the CV gives and takes back the three it names", async () => {
  const say = async (what: string, enabled: boolean) => { saved.length = 0; await changeCareer({} as never, { action: "consent", experienceId: "00000000-0000-4000-8000-000000000001", enabled, what }); return saved[0]; };
  expect(await say("count", true)).toEqual({ aggregate_consent: true });
  expect(await say("skills", false)).toEqual({ skills_consent: false });
  expect(await say("history", true)).toEqual({ history_consent: true });
  for (const on of [true, false]) expect(await say("all", on)).toEqual({ aggregate_consent: on, skills_consent: on, history_consent: on });
  expect(CareerChange.safeParse({ action: "consent", experienceId: "00000000-0000-4000-8000-000000000001", enabled: true, what: "story" }).success).toBe(false);
});
