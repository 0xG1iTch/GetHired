// UX-105: published research about Morocco, on the Job market and My CV pages.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ResearchItem } from "@/components/market/research";
import { type Research, researchFor } from "@/lib/research";
import { knownSkills } from "@/lib/skills";

const item: Research = { id: "a", kind: "figure", title: "What posts ask for", detail: "It covers every job.", points: [{ label: "SQL", other: 30, value: 10 }], series: ["In posts", "Hired"], unit: "%", skills: ["sql", "java"], cv: true, source: "World Bank", url: "https://www.worldbank.org/", published_on: "2026-06-01", data_from: "LinkedIn, 2023", checked_on: "2026-12-25" };
test("a fact always shows its source, its month and the age of its data, and says which value is which", () => {
  const html = renderToStaticMarkup(<ResearchItem item={item} shown={new Set(["sql"])} />);
  for (const said of ["World Bank", "June 2026", "Data: LinkedIn, 2023", "10%", "30%", "In posts", "Hired", "you show it"]) expect(html).toContain(said);
  expect(html).toContain("--share:100%");
});
test("My CV gets the facts about the skills of the target first, and only those meant for a CV", () => {
  const other = { ...item, id: "b", skills: ["react"], published_on: "2026-11-01" }, not = { ...item, id: "c", cv: false };
  expect(researchFor([item, other, not], ["sql"]).map((r) => r.id)).toEqual(["a", "b"]);
  expect(researchFor([item, other, not], []).map((r) => r.id)).toEqual(["b", "a"]);
});
test("the first facts name only skills we know", () => {
  const sql = readFileSync("supabase/migrations/20261225130000_research.sql", "utf8"), named = [...sql.matchAll(/'\{([a-z,]+)\}', (?:true|false)/g)].flatMap((m) => m[1].split(","));
  expect(named.length).toBeGreaterThan(5);
  for (const skill of named) expect([...knownSkills], skill).toContain(skill);
});
