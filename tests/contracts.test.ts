import { expect, test } from "vitest";
import { Experience, Match, PlacementSummary, Practice } from "@/lib/contracts";
import { viewer, matches } from "@/fixtures/demo";
import { community } from "@/services/community";
import { rankMatches } from "@/services/ranking";

test("a count below three can't be expressed", () => {
  expect(PlacementSummary.safeParse({ visible: true, companyId: "atlas-labs", field: "backend", count: 2 }).success).toBe(false);
});

test("an interview can't be recorded as started work", () => {
  const interview = {
    id: "x", companyId: "atlas-labs", field: "backend", engagement: "internship", roleTitle: "Intern", year: 2026, kind: "application",
    startedWork: true, currentlyWorking: false, stageReached: "interview", outcome: "rejected", aggregateConsent: true,
  };
  expect(Experience.safeParse(interview).success).toBe(false);
  expect(Experience.safeParse({ ...interview, startedWork: false }).success).toBe(true);
});

// Contract fixture ordering: live service integration is covered in m4-matching.test.ts.
test("history wins inside a band, never across bands, and fit only ignores it", async () => {
  const ids = async (sortByFitOnly: boolean) => rankMatches(matches, { fitOnly: sortByFitOnly }).map((m) => Match.parse(m).job.id);
  expect(await ids(false)).toEqual(["atlas-backend", "cedar-api", "north-backend"]);
  expect(await ids(true)).toEqual(["cedar-api", "atlas-backend", "north-backend"]);
});

test("practice always cites a source, and falls back to the listing", async () => {
  expect(Practice.parse(await community.suggestPractice(viewer, "atlas-backend")).sources[0].kind).toBe("story");
  expect(Practice.parse(await community.suggestPractice(viewer, "cedar-api")).sources[0].kind).toBe("job");
});
