import { expect, it } from "vitest";
import { type ListedStory, type StoryChoice, filterStories, kinds, oneOf } from "@/lib/story-filter";

const story = (company: string, more: Partial<ListedStory> = {}): ListedStory => ({ origin: "student", kind: "work", field: "backend", company, year: 2025, text: "", ...more });
const all = [story("Zeta", { year: 2024 }), story("Alpha", { origin: "team", kind: "application", year: 2026, text: "Asked about Node.js" }), story("Mid", { origin: "form", field: null, year: null }), story("Aaa", { origin: "demo", year: 2030 })];
const names = (choice: Partial<StoryChoice> = {}) => filterStories(all, { q: "", field: "", kind: "", from: "", sort: "recommended", ...choice }).map((s) => s.company);

it("keeps the recommended order, and demo stories last in every order (UX-106)", () => {
  expect(names()).toEqual(["Zeta", "Alpha", "Mid", "Aaa"]);
  expect(names({ sort: "date" })).toEqual(["Alpha", "Zeta", "Mid", "Aaa"]);
  expect(names({ sort: "company" })).toEqual(["Alpha", "Mid", "Zeta", "Aaa"]);
});
it("combines the filters and searches the company and the story text", () => {
  expect(names({ q: "nodejs" })).toEqual(["Alpha"]);
  expect(names({ q: "zeta" })).toEqual(["Zeta"]);
  expect(names({ field: "backend", from: "student" })).toEqual(["Zeta"]);
  expect(names({ kind: "application", from: "form" })).toEqual([]);
});
it("ignores an unknown value in the address", () => {
  expect([oneOf(kinds, "work"), oneOf(kinds, "toString"), oneOf(kinds, ["work"]), oneOf(kinds, undefined)]).toEqual(["work", "", "", ""]);
});
