// UX-97: every city we know has its place on the net, and an offer without a city is never shown as if it named one.
import { expect, test } from "vitest";
import { cities } from "@/lib/cities";
import { cityPoints, LEVELS, MAP, net } from "@/lib/morocco";
import { joinCities, placeOffer } from "@/lib/offer-map";

test("each city of our list is on the map, and north is up", () => {
  expect(Object.keys(cityPoints).toSorted()).toEqual([...cities].toSorted());
  for (const [name, [x, y]] of Object.entries(cityPoints)) expect(x > 0 && x < MAP.width && y > 0 && y < MAP.height, name).toBe(true);
  const order = ["Tanger", "Rabat", "Casablanca", "Marrakech", "Agadir", "Laâyoune", "Dakhla"].map((c) => cityPoints[c][1]); expect(order).toEqual(order.toSorted((a, b) => a - b));
  expect(cityPoints.Oujda[0]).toBeGreaterThan(cityPoints.Rabat[0]);
});
test("the net is the same net whatever is lit, and it lights up only around a city with offers", () => {
  const threads = (layers: string[]) => layers.join("").split("M").length - 1, dark = net([]), lit = net([[...cityPoints.Casablanca, 60]]);
  expect(threads(dark)).toBeGreaterThan(3000); expect(dark.slice(0, LEVELS).join("")).toBe(""); expect(threads(lit)).toBe(threads(dark));
  for (const layer of lit.slice(0, LEVELS)) for (const [, x, y] of layer.matchAll(/M([\d.]+) ([\d.]+)/g)) expect(Math.hypot(+x - cityPoints.Casablanca[0], +y - cityPoints.Casablanca[1])).toBeLessThan(70);
});
test("the offer's own city wins, then its company's, then Casablanca, and a guess always says so", () => {
  expect(placeOffer({ city: "Fez", remote: "no" })).toEqual({ city: "Fès", sure: true, note: null });
  expect(placeOffer({ city: "Rabat or Casablanca", remote: "no" })).toMatchObject({ city: "Rabat", sure: true });
  expect(placeOffer({ city: null, remote: "no" }, { cities: ["Tanger", "Rabat"] })).toEqual({ city: "Tanger", sure: false, note: "No city given. Shown where the company is" });
  expect(placeOffer({ city: null, remote: "morocco-only" }, { cities: [] })).toEqual({ city: "Casablanca", sure: false, note: "Remote from Morocco. Shown in Casablanca by default" });
  expect(placeOffer({ city: "Atlantis", remote: "no" })).toMatchObject({ city: "Casablanca", sure: false, note: expect.stringContaining('"Atlantis"') });
});
test("the lines join every city once", () => { expect(joinCities(["Casablanca", "Rabat", "Fès", "Oujda"])).toEqual([["Casablanca", "Rabat"], ["Rabat", "Fès"], ["Fès", "Oujda"]]); });
