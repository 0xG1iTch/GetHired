// Addresses that open LinkedIn in the student's own account. We only build the link: nothing is fetched from LinkedIn or stored.

/** Any LinkedIn company, school or showcase address, with or without https, a country or tracking, to one form. Null when it isn't such a page. */
export function companyPage(text: string): string | null {
  const name = /^(?:https?:\/\/)?(?:[a-z]{1,3}\.)?linkedin\.com\/(?:company|school|showcase)\/([^/?#\s]{1,150})/i.exec(text.trim())?.[1];
  return name ? `https://www.linkedin.com/company/${name.toLowerCase()}` : null;
}

const search = (company: string, words = "", network?: "F" | "S") => {
  const name = company.replace(/"/g, " ").replace(/\s+/g, " ").trim();
  // LinkedIn silently drops a filter it stops knowing, so the company's name is in the keywords too: the list gets wider, not wrong.
  const filters = new URLSearchParams({ keywords: `"${name}"${words && ` ${words}`}`, company: name, ...(network && { network: `["${network}"]` }), origin: "FACETED_SEARCH" });
  return `https://www.linkedin.com/search/results/people/?${filters.toString().replace(/\+/g, "%20")}`;
};
/** People at a company the student is connected to: "first" are their own connections, "second" are friends of friends. */
export const connectionsAt = (company: string, degree: "first" | "second") => search(company, "", degree === "first" ? "F" : "S");
/**
 * People at a company whose profile has one of these words, the most useful word first. With its LinkedIn page we open the page's own
 * People tab, which lists only its members but is not known to understand OR, so it gets the first word. Without it, a search with all of them.
 */
export function peopleAt(company: string, page: string | null, words: string[]): string {
  if (page) return `${page}/people/?keywords=${encodeURIComponent(words[0])}`;
  const each = words.map((word) => word.includes(" ") ? `"${word}"` : word);
  return search(company, each.length > 1 ? `(${each.join(" OR ")})` : words[0]);
}
export const recruiterWords = ["recruiter", "talent acquisition", "recruteur", "recrutement", "RH"];
