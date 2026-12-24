import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import ids from "@/lib/logos.json";
import { logoOf } from "@/lib/logos";

it("lists every logo we ship, and nothing else", () => {
  expect([...ids].sort()).toEqual(readdirSync("public/logos").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).sort());
  expect(logoOf("alten")).toBe("/logos/alten.png");
  expect(logoOf("constructor")).toBeNull();
});
