import ids from "./logos.json";

const known = new Set(ids);
/** The path of a company's logo, or null when public/logos has none. After adding a logo, add its id to logos.json. */
export const logoOf = (companyId: string): string | null => known.has(companyId) ? `/logos/${companyId}.png` : null;
