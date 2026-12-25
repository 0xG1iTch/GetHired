// UX-104: the next coding pattern follows what the student knows, their role and the days left.
import { expect, test } from "vitest";
import { patterns } from "@/lib/learn";
import { daysLeft, type Level, noPractice, practiceOrder, readPractice } from "@/lib/practice";
import { roleById } from "@/lib/roles";

const today = "2026-12-25";
const kept = (marks: Record<string, [Level, string?]>, interview = "") => ({ interview, marks: Object.fromEntries(Object.entries(marks).map(([id, [level, on = today]]) => [id, { level, on }])) });
const ids = (...args: Parameters<typeof practiceOrder>) => practiceOrder(...args).map((step) => step.pattern.id);

test("UX-104 basics only point to patterns above, and every pattern shows once after its basics", () => {
  patterns.forEach((one, i) => { for (const basic of one.after) expect(patterns.slice(0, i).some((p) => p.id === basic), one.id).toBe(true); });
  for (const field of ["backend", "systems", "devops", "frontend", "fullstack", "data-ai"] as const) {
    const order = ids(noPractice, today, { title: "Role", field });
    expect(order.toSorted()).toEqual(patterns.map((p) => p.id).toSorted());
    for (const one of patterns) for (const basic of one.after) expect(order.indexOf(basic), `${field}: ${one.id}`).toBeLessThan(order.indexOf(one.id));
  }
});

test("UX-104 solid steps aside and opens what builds on it", () => {
  const steps = practiceOrder(kept({ "hash-maps": ["solid"] }), today);
  expect(steps[0].pattern.id).toBe("two-pointers");
  expect(steps.at(-1)).toMatchObject({ pattern: { id: "hash-maps" }, state: "solid" });
  expect(steps.find((s) => s.pattern.id === "graphs")).toMatchObject({ state: "blocked", why: "It builds on Stack. Get that solid first." });
});

test("UX-104 shaky waits three days, or one in the last week, then comes first", () => {
  const yesterday = { stack: ["shaky", "2026-12-24"] as [Level, string] };
  expect(practiceOrder(kept(yesterday), today).find((s) => s.pattern.id === "stack")).toMatchObject({ state: "waiting", why: "Shaky. Review it again in 2 days." });
  expect(practiceOrder(kept({ stack: ["shaky", "2026-12-22"] }), today)[0]).toMatchObject({ state: "ready", pattern: { id: "stack" } });
  expect(ids(kept(yesterday, "2026-12-30"), today)[0]).toBe("stack");
  expect(practiceOrder(kept({ "hash-maps": ["shaky"], stack: ["shaky"] }), today)[0].state).toBe("waiting");
});

test("UX-104 the role brings its patterns, and what leads to them, forward", () => {
  expect(ids(noPractice, today)[0]).toBe("hash-maps");
  expect(practiceOrder(noPractice, today, roleById("frontend"))[0]).toMatchObject({ pattern: { id: "stack" }, why: "New. We suggest it early for this role: Frontend developer." });
});

test("UX-104 days left say what fits, and a past or empty date changes nothing", () => {
  expect(practiceOrder(kept({}, "2026-12-27"), today).filter((s) => s.fits)).toHaveLength(1);
  expect(practiceOrder(kept({}, today), today)[0].fits).toBe(true);
  expect(practiceOrder(kept({}, "2026-12-01"), today)).toEqual(practiceOrder(noPractice, today));
  expect([daysLeft("", today), daysLeft("2026-12-24", today), daysLeft(today, today)]).toEqual([null, null, 0]);
});

test("UX-104 a broken copy is ignored, and a broken date keeps the marks", () => {
  expect([readPractice(null), readPractice("{"), readPractice('{"marks":{"stack":{"level":"great","on":"x"}},"interview":""}')]).toEqual([null, null, null]);
  expect(readPractice(JSON.stringify({ ...kept({ stack: ["solid"] }), interview: "12026-01-01" }))).toEqual(kept({ stack: ["solid"] }));
});
