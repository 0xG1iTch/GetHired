// UX-101: reviewers read the counts, a student gets nothing, and an empty chart says why.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
const { is, use } = vi.hoisted(() => ({ is: { reviewer: true }, use: vi.fn() }));
vi.mock("../app/(app)/viewer", () => ({ requireViewer: async () => ({ userId: "me", isReviewer: is.reviewer, has42: false }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); } }));
vi.mock("@/services/admin-usage", async (real) => ({ ...await real<object>(), usage: use, readFeedback: async () => ({ new: { idea: 0, problem: 1, love: 0 }, total: 1, items: [{ id: "1", kind: "problem", status: "new", answer: null, text: "The page is slow", sent_on: "2026-12-24" }] }) }));
import { every } from "@/services/admin-usage";
import UsagePage from "../app/(app)/review/usage/page";

const week = (people: number) => ["18", "19", "20", "21", "22", "23", "24"].map((d) => ({ day: `2026-12-${d}`, people: d === "24" ? people : 0, pages: d === "24" ? people * 4 : 0 }));
const none = { by_day: week(0), visits: { pages_opened: 0, period_before: { pages_opened: 0 } }, actions: [], pages: [], come_back_to: [], searches: [], companies_opened: [], signals: [], features_students_use: [{ feature: "Bring in projects", students: 4 }, { feature: "Add a CV", students: "fewer than 3" }], preferences: { career_path: [], cities: [], looking_for: [], event_topics: [] } };
const page = async (days?: string) => renderToStaticMarkup(await UsagePage({ searchParams: Promise.resolve({ days }) })).replace(/<style.*?<\/style>/g, "");
beforeEach(() => { is.reviewer = true; use.mockResolvedValue(none); });

test("a student can't open it, and nothing is read for them", async () => { is.reviewer = false; use.mockClear(); await expect(page()).rejects.toThrow("not found"); expect(use).not.toHaveBeenCalled(); });
test("before the first visit it says so and draws no column", async () => { const seen = await page(); expect(seen).toContain("No visit counted in this period yet"); expect(seen).not.toContain("market-columns"); expect(seen).toContain("so a number never points at one student"); expect(seen).toContain("Fewer than 3 students: add a CV"); });
test("with visits it draws each day, and compares only when there is something before", async () => {
  use.mockResolvedValue({ ...none, by_day: week(5), visits: { pages_opened: 20, period_before: { pages_opened: 0 } }, companies_opened: [{ id: "acme", name: "Acme", people: 4 }] });
  const seen = await page(); expect(seen).toContain("24 Dec: 5 people, 20 pages"); expect(seen).toContain("nothing to compare with yet"); expect(seen).toContain('href="/companies/acme"');
  use.mockResolvedValue({ ...none, by_day: week(5), visits: { pages_opened: 20, period_before: { pages_opened: 25 } } }); expect(await page()).toContain("20 pages opened, 5 fewer than in the 7 days before.");
  await page("28"); expect(use).toHaveBeenLastCalledWith(expect.anything(), 28);
});
test("nothing is cut: a long list keeps every row, and a long read goes on until its end", async () => {
  use.mockResolvedValue({ ...none, companies_opened: Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, name: `Company ${i}`, people: 50 - i })) });
  const seen = await page(); expect(seen).toContain("Show 34 more"); expect(seen).toContain('href="/companies/c39"');
  const rows = Array.from({ length: 2500 }, (_, i) => i); expect(await every((from, to) => Promise.resolve({ data: rows.slice(from, to + 1), error: null }))).toEqual(rows);
});
