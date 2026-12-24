import { expect, it } from "vitest";
import { stages } from "@/lib/stages";
import { findPages } from "@/components/shell/nav";

it("marks a step done only from what the student saved (UX-06)", () => {
  const empty = stages({ skills: 0, suggested: "sap", applications: 0, worked: 0 });
  expect(empty.map((s) => s.done)).toEqual([false, false, false, false, false]);
  expect(empty[2].now).toBe("Starts once you confirm a skill");
  const suggested = stages({ skills: 3, path: "Backend developer", goal: null, suggested: "docker", applications: 0, worked: 0 });
  expect(suggested.map((s) => s.done)).toEqual([true, true, false, false, false]);
  expect(suggested[2].now).toBe("We suggest Docker");
});
it("finds the roadmap by its old names", () => {
  for (const old of ["career paths", "action plan"]) expect(findPages(old, false).map(([url]) => url)).toContain("/roadmap");
});
