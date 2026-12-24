import { expect, test } from "vitest";
import { nextSteps, type Standing } from "@/services/next-steps";

const base: Standing = { projects: 1, confirmed: ["docker"], waiting: [], path: "DevOps", points: null, matches: [], learn: [], company: () => "Company" };
test("a student without a CV hears what it gives them, and the AI never hears about it", () => {
  expect(nextSteps({ ...base, cv: false })).toEqual([expect.objectContaining({ title: "Get your CV score", href: "/cv" })]);
  expect(nextSteps({ ...base, cv: true })).toEqual([]);
  expect(nextSteps(base), "the AI's list leaves it undefined").toEqual([]);
});
