import { expect, it } from "vitest";
import { gapsIn, helpFor } from "@/lib/story-help";

it("asks only for what the text leaves out, in English and French", () => {
  expect(gapsIn("I found it on LinkedIn, they asked me about SQL, prepare your projects")).toEqual([]);
  expect(gapsIn("Stage chez eux, recommandé par un ami")).toEqual(["asked", "advice"]);
  expect(gapsIn("She liked the team")).toEqual(["route", "asked", "advice"]);
});
it("closes a gap with its own answer, so the next question comes", () => {
  for (const own of [true, false]) for (const gap of ["route", "asked", "advice"] as const) for (const { label, adds } of helpFor(gap, own).answers)
    if (gap === "asked" || gap === "advice" || label !== "") expect(gapsIn(`The team was kind. ${adds}`), adds).not.toContain(gap);
  expect(helpFor("route", false).answers.map((a) => a.label)).toContain("Someone they knew");
});
