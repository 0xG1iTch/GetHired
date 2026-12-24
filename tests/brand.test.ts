import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { brand, logoOf } from "@/lib/brand";
import colors from "@/lib/logo-colors.json";

it("knows the colour of every logo we ship (else run node scripts/logo-colors.mjs)", () => {
  expect(Object.keys(colors).sort()).toEqual(readdirSync("public/logos").filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)).sort());
});
it("finds a logo and its colour by id or path, and stays neutral for the rest", () => {
  expect(logoOf("alten")).toBe("/logos/alten.png");
  expect(brand("alten")).toEqual(brand("/logos/alten.png"));
  expect(logoOf("not-a-company")).toBeNull();
  for (const unknown of [null, undefined, "", "constructor", "data:image/png;base64,AAAA"]) expect(brand(unknown)).toBeUndefined();
});
