import { expect, test } from "vitest";
import { cities, cityIn, cityKey, findCity, mainCities, MAX_CITIES, onlyCities, placesText, regions } from "@/lib/cities";
import { Cities } from "@/lib/mission";
import { scorePreferences } from "@/services/ranking";
import { matches } from "@/fixtures/demo";

test("every city appears once, the quick picks are real cities, and all of them together can be saved", () => {
  expect(new Set(cities.map(cityKey)).size).toBe(cities.length);
  for (const city of mainCities) expect(cities).toContain(city);
  expect(cities.length).toBeGreaterThan(80);
  expect(cities.length).toBeLessThanOrEqual(MAX_CITIES);
});

test("other spellings are the same city, so a preference never misses an offer because of an accent", () => {
  for (const [typed, city] of [["fes", "Fès"], ["Fez", "Fès"], ["TANGIER", "Tanger"], ["Benguerir", "Ben Guerir"], ["kenitra", "Kénitra"], ["Marrakesh", "Marrakech"], ["casa", "Casablanca"]]) expect(findCity(typed)).toBe(city);
  expect(findCity("Paris")).toBeUndefined();
  const job = { ...matches[0].job, city: "Benguerir", remote: "no" as const };
  const prefs = { engagement: job.engagement, remoteOk: false, startFrom: null, minMonthlyMad: null };
  expect(scorePreferences(job, { ...prefs, cities: ["Ben Guerir"] })).toBe(1);
  expect(scorePreferences(job, { ...prefs, cities: ["Rabat"] })).toBe(0);
});

test("a pasted offer names its city, and a long choice stays readable", () => {
  expect(cityIn("Poste basé à Tanger, déplacements à Rabat")).toBe("Tanger");
  expect(cityIn("Big sale in the shop")).toBe("");
  expect(placesText([])).toBe("Anywhere in Morocco");
  expect(placesText(regions[1][1])).toBe("Rabat-Salé-Kénitra region");
  expect(placesText(["Rabat", "Salé", "Fès", "Oujda"])).toBe("Rabat, Salé and 2 more");
});

test("Morocco is no city: it means anywhere, so it never costs a student points", () => {
  expect(onlyCities(["Rabat"])).toEqual(["Rabat"]);
  for (const saved of [["Morocco"], ["Rabat", "maroc"], ["Anywhere in Morocco"]]) expect(Cities.parse(saved)).toEqual([]);
  expect(placesText(Cities.parse(["Morocco"]))).toBe("Anywhere in Morocco");
});
