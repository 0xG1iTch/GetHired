// Moroccan cities by region, for every place that asks "where?". The names are the usual ones in job offers.
export const regions: readonly (readonly [string, readonly string[]])[] = [
  ["Casablanca-Settat", ["Casablanca", "Mohammedia", "El Jadida", "Settat", "Berrechid", "Nouaceur", "Bouskoura", "Benslimane", "Bouznika", "Médiouna", "Dar Bouazza", "Had Soualem", "Aïn Harrouda", "Tit Mellil", "Azemmour", "Sidi Bennour"]],
  ["Rabat-Salé-Kénitra", ["Rabat", "Salé", "Kénitra", "Témara", "Skhirat", "Bouknadel", "Khémisset", "Tiflet", "Sidi Kacem", "Sidi Slimane", "Souk El Arbaa"]],
  ["Tanger-Tétouan-Al Hoceïma", ["Tanger", "Tétouan", "Al Hoceïma", "Larache", "Asilah", "Ksar El Kébir", "Chefchaouen", "Martil", "M'diq", "Fnideq", "Ouezzane"]],
  ["Marrakech-Safi", ["Marrakech", "Ben Guerir", "Safi", "Essaouira", "El Kelâa des Sraghna", "Youssoufia", "Chichaoua", "Tahannaout"]],
  ["Béni Mellal-Khénifra", ["Khouribga", "Béni Mellal", "Khénifra", "Oued Zem", "Fquih Ben Salah", "Kasba Tadla", "Bejaâd", "Azilal"]],
  ["Fès-Meknès", ["Fès", "Meknès", "Taza", "Sefrou", "Ifrane", "Azrou", "El Hajeb", "Taounate", "Missour"]],
  ["Souss-Massa", ["Agadir", "Inezgane", "Aït Melloul", "Taroudant", "Tiznit", "Ouled Teïma", "Biougra", "Tata"]],
  ["Oriental", ["Oujda", "Nador", "Berkane", "Taourirt", "Guercif", "Jerada", "Saïdia", "Driouch", "Bouarfa", "Figuig"]],
  ["Drâa-Tafilalet", ["Errachidia", "Ouarzazate", "Midelt", "Tinghir", "Zagora", "Erfoud", "Rissani"]],
  ["Guelmim-Oued Noun", ["Guelmim", "Tan-Tan", "Sidi Ifni", "Assa"]],
  ["Laâyoune-Sakia El Hamra", ["Laâyoune", "Boujdour", "Tarfaya", "Es-Semara"]],
  ["Dakhla-Oued Ed-Dahab", ["Dakhla", "Aousserd"]],
];
export const cities: readonly string[] = regions.flatMap(([, names]) => names);
/** One tap each: the campuses of 1337 and the cities with most tech offers. */
export const mainCities = ["Casablanca", "Rabat", "Tanger", "Marrakech", "Agadir", "Fès", "Tétouan", "Khouribga", "Ben Guerir", "Kénitra", "Meknès", "Oujda"];
export const MAX_CITIES = 100;

const spellings: Record<string, string> = { fez: "fes", tangier: "tanger", tangiers: "tanger", casa: "casablanca", marrakesh: "marrakech", benguerir: "benguerir", tetuan: "tetouan", mdik: "mdiq", oujdaangad: "oujda", darelbeida: "casablanca", casanearshore: "casablanca" };
/** "Fes", "Fez" and "Fès" are one city. */
export function cityKey(name: string): string {
  const key = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z]/g, "");
  return spellings[key] ?? key;
}
/** "Morocco" is no city: choosing it means anywhere, the same as choosing nothing. */
export const isAnywhere = (name: string): boolean => ["morocco", "maroc", "anywhere", "anywhereinmorocco"].includes(cityKey(name));
export const onlyCities = (names: readonly string[]): string[] => (names.some(isAnywhere) ? [] : [...names]);
const byKey = new Map(cities.map((city) => [cityKey(city), city]));
export const findCity = (name: string): string | undefined => byKey.get(cityKey(name));

/** The first main city a text names, for reading a pasted offer without AI. */
export function cityIn(text: string): string {
  const plain = ` ${text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z]+/g, " ")} `;
  const at = (city: string) => plain.indexOf(` ${city.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()} `);
  return [...mainCities, "Mohammedia", "El Jadida", "Témara", "Nouaceur"].filter((city) => at(city) >= 0).sort((a, b) => at(a) - at(b))[0] ?? "";
}

/** A short text for any number of cities. */
export function placesText(names: readonly string[]): string {
  if (!names.length) return "Anywhere in Morocco";
  const region = regions.find(([, all]) => all.length === names.length && all.every((city) => names.includes(city)));
  if (region) return `${region[0]} region`;
  return names.length <= 3 ? names.join(", ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}
