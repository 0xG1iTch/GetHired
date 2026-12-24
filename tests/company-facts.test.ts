// The facts about companies are data we wrote down from public pages. This keeps typos, dead shapes and missing files out.
import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { isSharedMailbox } from "@/lib/apply";
import { findCity } from "@/lib/cities";
import { sectors } from "@/lib/offers";

const sql = readFileSync("supabase/migrations/20261224050000_company_facts.sql", "utf8");
const text = "(?:null|'((?:[^']|'')*)')";
const rows = [...sql.matchAll(new RegExp(`^  \\(${text}, ${text}(?:::text)?, ${text}(?:::text)?, ${text}, ${text}, '\\{(.*?)\\}', ${text}(?:::text)?, ${text}(?:::text)?\\)`, "gm"))].map(([, id, website, careers, sector, about, cities, logo, mail]) => ({ id, website, careers, sector, about, cities: cities ? cities.split(",").map((c) => c.replaceAll('"', "")) : [], logo, mail }));

// Same facts, with the name because most of these are new.
const members = readFileSync("supabase/migrations/20261224090000_finance_city_companies.sql", "utf8");
const added = [...members.matchAll(new RegExp(`^  \\(${text}, ${text}, ${text}(?:::text)?, ${text}(?:::text)?, ${text}, ${text}, '\\{(.*?)\\}', ${text}(?:::text)?\\)`, "gm"))].map(([, id, name, website, careers, sector, about, cities, logo]) => ({ id, name, website, careers, sector, about, cities: cities.split(",").map((c) => c.replaceAll('"', "")), logo, mail: undefined }));

test("every company has one row, a known sector and one short sentence", () => {
  expect(rows.length).toBe(450);
  expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  expect(added.length).toBe(members.split("\n").filter((line) => line.startsWith("  ('") && line.includes("Casablanca")).length);
  const known = new Set(rows.map((r) => r.id));
  expect(added.filter((r) => known.has(r.id))).toEqual([]);
  for (const { id, sector, about } of [...rows, ...added]) {
    expect(sectors, id).toContain(sector);
    expect(about.length, id).toBeGreaterThan(4);
    expect(about.length, id).toBeLessThanOrEqual(160);
    expect(about, id).not.toMatch(/\b(leading|best|innovative|world-class|n°1)\b/i); // facts, never praise (PROD-11)
  }
});
test("links are https, cities are ones we know, logos are files we ship and mailboxes are shared ones", () => {
  for (const { id, website, careers, cities, logo, mail } of [...rows, ...added]) {
    for (const link of [website, careers]) if (link) expect(URL.canParse(link) && link.startsWith("https://"), `${id} ${link}`).toBe(true);
    for (const city of cities) expect(findCity(city), `${id} ${city}`).toBe(city);
    if (logo) expect(existsSync(`public${logo}`), `${id} ${logo}`).toBe(true);
    if (mail) expect(isSharedMailbox(mail), `${id} ${mail}`).toBe(true);
  }
  expect(rows.filter((r) => r.logo).length).toBeGreaterThan(300);
  expect(rows.filter((r) => r.mail)).toHaveLength(13);
});
test("event logos are files we ship too", () => {
  const events = readFileSync("supabase/migrations/20261224040000_experience_and_events.sql", "utf8");
  for (const [, logo] of events.matchAll(/'(\/logos\/event-[a-z-]+\.png)'/g)) expect(existsSync(`public${logo}`), logo).toBe(true);
});
