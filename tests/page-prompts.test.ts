import { expect, test } from "vitest";
import { interpret } from "@/agent/guided";
import { pagePrompts } from "@/components/chat/page-prompts";

const none = { selected: null, visibleJobIds: [] };
const pages = ["/agent", "/opportunities", "/companies", "/stories", "/roadmap", "/roadmap/backend", "/market", "/cv", "/events", "/applications", ""];

test("the questions follow the page and what is open on it (UX-110)", () => {
  expect(pagePrompts("/opportunities/x", { selected: { kind: "job", id: "x" }, visibleJobIds: [] })[0]).toMatch(/this role/);
  expect(pagePrompts("/companies/x", { selected: { kind: "company", id: "x" }, visibleJobIds: [] })[0]).toMatch(/this company/);
  expect(pagePrompts("/opportunities", { selected: null, visibleJobIds: ["a", "b"] })[0]).toMatch(/Compare/);
  expect(pagePrompts("/opportunities", none).join()).not.toMatch(/Compare|first role/); // nothing to compare
});

test("a question about other students never turns into a list of offers", () => {
  for (const question of ["How did other students get in?", "How did students get in here?", "How did students get their internship?"]) expect(interpret(question).action).toBeNull();
  expect(interpret("Which offer should I apply to first?").action).toBe("explain"); // advice, not an order
  expect(interpret("Apply to the first offer for me").action).toBe("refuse");
});

test("no suggestion asks for something the assistant must refuse (ARCH-26)", () => {
  for (const page of pages) for (const question of pagePrompts(page, none)) expect(interpret(question).action, question).not.toBe("refuse");
});
