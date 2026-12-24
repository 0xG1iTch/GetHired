import { expect, it } from "vitest";
import { interpret } from "@/agent/guided";
import { guidedSteps } from "@/components/chat/guided-steps";

const actions = (context: Parameters<typeof guidedSteps>[0]) => guidedSteps(context).map((step) => interpret(step.ask).action);

it("offers only steps the guided answers know, for what is on screen", () => {
  expect(actions({ selected: null, visibleJobIds: [] })).toEqual(["next", "find", "paths", "learning", "tracking", "profile"]);
  expect(actions({ selected: null, visibleJobIds: ["a", "b"] })).toEqual(["next", "find", "explain", "prepare", "compare", "paths", "learning", "tracking", "profile"]);
  expect(actions({ selected: { kind: "job", id: "a" }, visibleJobIds: [] })).toEqual(["next", "find", "explain", "prepare", "paths", "learning", "tracking", "profile"]);
});

it("runs the open offer, not the first one", () => {
  const ask = guidedSteps({ selected: null, visibleJobIds: ["a", "b", "c", "d", "e", "f", "g"] }, "g").find((step) => step.name === "Explain this role")!.ask;
  expect(interpret(ask)).toMatchObject({ action: "explain", ordinal: 7 });
});
