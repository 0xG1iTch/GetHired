// Every step of the landing page's tour has its laptop and its phone screen, or a visitor sees a broken picture (UX-87).
import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { steps } from "@/components/landing/tour";

test("each step has both screens", () => {
  expect(steps.flatMap(([file]) => ["wide", "phone"].map((size) => `public/tour/${file}-${size}.webp`)).filter((path) => !existsSync(path))).toEqual([]);
});
