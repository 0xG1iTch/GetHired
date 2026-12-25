// Addresses that open LinkedIn in the student's own account. We only build the link: nothing is fetched from LinkedIn or stored.

/** Any LinkedIn company, school or showcase address, with or without https, a country or tracking, to one form. Null when it isn't such a page. */
export function companyPage(text: string): string | null {
  const name = /^(?:https?:\/\/)?(?:[a-z]{1,3}\.)?linkedin\.com\/(?:company|school|showcase)\/([^/?#\s]{1,150})/i.exec(text.trim())?.[1];
  return name ? `https://www.linkedin.com/company/${name.toLowerCase()}` : null;
}

// What LinkedIn does with these addresses, checked on the site on 25 Dec 2026: its `company` filter empties a list of connections,
// a company page's People tab drops `keywords`, and a school typed as a keyword rarely matches the school.
/** The name people write in their profile: "Danone (Centrale Danone)" and "TNT / FedEx" match nobody as one phrase. */
const shortName = (company: string) => company.replace(/"/g, " ").replace(/\s+/g, " ").trim().split(/ [/(]/)[0];
const phrase = (words: string) => (words.includes(" ") ? `"${words}"` : words);
const search = (company: string, words = "", filter: Record<string, string> = {}) => {
  const filters = new URLSearchParams({ keywords: `${phrase(shortName(company))}${words && ` ${words}`}`, ...filter, origin: "FACETED_SEARCH" });
  return `https://www.linkedin.com/search/results/people/?${filters.toString().replace(/\+/g, "%20")}`;
};
/** People at a company the student is connected to: "first" are their own connections, "second" are friends of friends. */
export const connectionsAt = (company: string, degree: "first" | "second") => search(company, "", { network: `["${degree === "first" ? "F" : "S"}"]` });
/** People at a company who studied at a school, with LinkedIn's own school filter. */
export const schoolAt = (company: string, school: string) => search(company, "", { schoolFreetext: `"${school.replace(/"/g, " ").trim()}"` });
/** People at a company whose profile has one of these words. */
export function peopleAt(company: string, words: string[]): string {
  const each = words.map(phrase);
  return search(company, each.length > 1 ? `(${each.join(" OR ")})` : each[0]);
}
export const recruiterWords = ["recruiter", "talent acquisition", "recruteur", "recrutement", "RH"];
