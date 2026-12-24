// UX-97: where an offer goes on the map, and what we say when its city isn't known. Never a guess without its label.
import { cityIn, findCity } from "./cities";
import { cityPoints } from "./morocco";

export const DEFAULT_CITY = "Casablanca";
export type Placed = { city: string; sure: boolean; note: string | null };
const place = (name: string | null | undefined) => { const city = name ? findCity(name) ?? cityIn(name) : ""; return city && city in cityPoints ? city : null; };

/** The offer's own city, else its company's main one, else Casablanca. `sure` is true only when the offer names the city. */
export function placeOffer(offer: { city: string | null; remote: string }, company?: { cities?: readonly string[] | null }): Placed {
  const remote = offer.remote !== "no", own = place(offer.city);
  if (own) return { city: own, sure: true, note: remote ? "Remote, or in this city" : null };
  const home = (company?.cities ?? []).map(place).find((city) => !!city), said = offer.city?.trim();
  const why = remote ? "Remote from Morocco" : said ? `The offer says "${said}", which isn't on our map` : "No city given";
  return home ? { city: home, sure: false, note: `${why}. Shown where the company is` } : { city: DEFAULT_CITY, sure: false, note: `${why}. Shown in ${DEFAULT_CITY} by default` };
}

/** Joins each city to the nearest one already joined, the busiest first, so the lines make one net. */
export function joinCities(names: readonly string[]): [string, string][] {
  const far = (a: string, b: string) => Math.hypot(cityPoints[a][0] - cityPoints[b][0], cityPoints[a][1] - cityPoints[b][1]);
  return names.slice(1).map((name, i) => [names.slice(0, i + 1).reduce((best, other) => (far(name, other) < far(name, best) ? other : best)), name]);
}
