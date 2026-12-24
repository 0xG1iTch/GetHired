import { existsSync, readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import catalogue from "@/fixtures/jobs.json";
import { matches, viewer } from "@/fixtures/demo";
import { SourcePolicy, type Match } from "@/lib/contracts";
import { liveFirst } from "@/services/ranking";
import { modelMatch, startingRole } from "@/services/agent-reads";
import offers from "@/sources/employer-careers.json";
import { canSendToModel, canStoreJob } from "@/sources/policy";

vi.mock("@/app/(app)/viewer", () => ({ requireViewer: async () => viewer }));
vi.mock("@/services/matching", () => ({ matching: { findOpenings: async () => matches } }));
vi.mock("@/services/companies", () => ({ listCompanies: async () => [] }));

const sql = ["20261223260000_live_offers", "20261224060000_checked_offers"].map((name) => readFileSync(`supabase/migrations/${name}.sql`, "utf8")).join("\n");
// The same permissions as the source row in the migration.
const policy = SourcePolicy.parse({ id: "employer-careers", name: "Employer careers pages", scope: "morocco", allow: { retrieve: true, display: true, store: true, rank: true, sendToModel: true },
  permissionRef: "manual-facts-and-link-only: docs/job-sourcing.md", attribution: "Added by hand", reviewedOn: "2026-12-23", retentionDays: 30, isFictional: false });

test("SRC-01 every live offer passes the source policy, and the migration holds the same ones", () => {
  expect(offers.length).toBeGreaterThan(20);
  expect(new Set(offers.map(o => o.id)).size).toBe(offers.length);
  for (const offer of offers) {
    expect(canStoreJob(offer, new Map([[policy.id, policy]]), { today: "2026-12-24" })).toMatchObject({ ok: true });
    expect(offer.applyUrl).toMatch(/^https:/);
    for (const value of [offer.id, offer.applyUrl.replaceAll("'", "''"), offer.lastCheckedAt]) expect(sql).toContain(value);
  }
  expect(sql).toContain("('employer-careers', 'Employer careers pages', 'morocco', true, true, true, true, true,");
  expect(canSendToModel(policy)).toBe(true);
});

test("every company logo in the migration is a file we ship", () => {
  const logos = [...sql.matchAll(/'(\/logos\/[a-z0-9-]+\.png)'/g)].map(m => m[1]);
  expect(logos.length).toBeGreaterThan(50);
  for (const logo of logos) expect(existsSync(`public${logo}`), logo).toBe(true);
});

test("SRC-34 demo listings never join a live list, and are offered only when nothing is live", () => {
  const match = (job: object) => ({ job }) as Match;
  const demo = catalogue.jobs.map(match), live = offers.map(match);
  expect(liveFirst([...demo, ...live])).toEqual(live);
  expect(liveFirst(demo)).toEqual(demo);
});

test("a plan starts from the best role the listing says enough about", () => {
  const first = { title: "First" }, second = { title: "Second" };
  expect(startingRole([first, second])).toBe(first);
  expect(startingRole([{}, { title: "No detail", insufficientDetail: true }, second])).toBe(second);
  expect(startingRole([])).toBeUndefined();
});

test("SRC-10 the student sees a restricted offer's title, only for roles in their own list", async () => {
  const { roleLabels } = await import("@/app/(app)/opportunities/labels");
  const first = matches[0].job;
  const labels = await roleLabels([first.id, "someone-elses-role"]);
  expect(Object.keys(labels)).toEqual([first.id]);
  expect(labels[first.id].title).toContain(first.title);
  expect(labels[first.id].detail).toMatch(/^You show: .+\. Still missing: .+\.$/);
});

test("SRC-10 the AI sees an offer's facts, never the education condition we quote from the listing", async () => {
  for (const offer of offers.filter(o => o.educationText)) {
    const seen = JSON.stringify(await modelMatch(viewer, { ...matches[0], job: offer } as Match, [policy], new Map([[offer.companyId, "Real company"]])));
    expect(seen).toContain(JSON.stringify(offer.title).slice(1, -1));
    expect(seen).not.toContain(offer.educationText!);
    expect(seen).toContain('"namesStudyLevel":true'); // said, so the AI never claims the student qualifies
    expect(seen).not.toContain("eligib");
  }
});
