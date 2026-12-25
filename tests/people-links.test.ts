import { describe, expect, it } from "vitest";
import { companyPage, connectionsAt, peopleAt, schoolAt } from "@/lib/people-links";

const filters = (href: string) => Object.fromEntries(new URL(href).searchParams);
const page = "https://www.linkedin.com/company/acme-maroc";

describe("companyPage", () => {
  it.each([
    "https://www.linkedin.com/company/acme-maroc", "linkedin.com/company/acme-maroc/", "http://ma.linkedin.com/company/Acme-Maroc/people/?keywords=x",
    " https://fr.linkedin.com/school/acme-maroc/about/ ", "www.linkedin.com/showcase/acme-maroc?trk=public_jobs#top",
  ])("reads %s", (text) => expect(companyPage(text)).toBe(page));
  it.each(["", "acme", "https://www.linkedin.com/in/someone", "https://www.linkedin.com/company/", "https://evil.com/linkedin.com/company/acme", "https://notlinkedin.com/company/acme", "https://linkedin.com.evil.com/company/acme"])("refuses %s", (text) => expect(companyPage(text)).toBeNull());
});

describe("people links (UX-86)", () => {
  it("opens the student's own connections, then friends of friends, with no company filter", () => {
    expect(connectionsAt("Acme", "first")).toBe("https://www.linkedin.com/search/results/people/?keywords=Acme&network=%5B%22F%22%5D&origin=FACETED_SEARCH");
    expect(filters(connectionsAt("Acme", "second")).network).toBe('["S"]');
  });
  it.each(["Société Générale", "Ernst & Young", "A+B = C#"])("keeps the name %s whole, as a phrase", (name) => {
    const href = connectionsAt(name, "first");
    expect(href).not.toMatch(/[\s+]/);
    expect(filters(href)).toEqual({ keywords: `"${name}"`, network: '["F"]', origin: "FACETED_SEARCH" });
  });
  it.each([["Danone (Centrale Danone)", "Danone"], ["TNT / FedEx", "TNT"], ["L'Oréal (Maroc)", "L'Oréal"], [' The "Acme"  Lab ', '"The Acme Lab"']])(
    "searches %s as %s", (name, keywords) => expect(filters(connectionsAt(name, "first")).keywords).toBe(keywords));
  it("uses LinkedIn's school filter", () =>
    expect(filters(schoolAt("Acme", "1337"))).toEqual({ keywords: "Acme", schoolFreetext: '"1337"', origin: "FACETED_SEARCH" }));
  it("searches by name with any of the words", () => {
    expect(filters(peopleAt("Acme", ["backend", "back end"])).keywords).toBe('Acme (backend OR "back end")');
    expect(filters(peopleAt("Acme Labs", ["back end"])).keywords).toBe('"Acme Labs" "back end"');
  });
});
