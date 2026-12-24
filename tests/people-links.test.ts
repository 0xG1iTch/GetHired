import { describe, expect, it } from "vitest";
import { companyPage, connectionsAt, peopleAt, recruiterWords } from "@/lib/people-links";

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
  it("opens the student's own connections, then friends of friends", () => {
    expect(connectionsAt("Acme", "first")).toBe("https://www.linkedin.com/search/results/people/?keywords=%22Acme%22&company=Acme&network=%5B%22F%22%5D&origin=FACETED_SEARCH");
    expect(filters(connectionsAt("Acme", "second")).network).toBe('["S"]');
  });
  it.each(["Société Générale", "Ernst & Young", "A+B = C#", "L'Oréal (Maroc)"])("keeps the name %s whole", (name) => {
    const href = connectionsAt(name, "first");
    expect(href).not.toMatch(/[\s+]/);
    expect(filters(href)).toEqual({ keywords: `"${name}"`, company: name, network: '["F"]', origin: "FACETED_SEARCH" });
  });
  it("can't be broken by a quote in the name", () => expect(filters(connectionsAt(' The "Acme"  Lab ', "first")).keywords).toBe('"The Acme Lab"'));
  it("searches by name with every word when the page isn't known", () => {
    expect(filters(peopleAt("Acme", null, ["backend", "back end"])).keywords).toBe('"Acme" (backend OR "back end")');
    expect(filters(peopleAt("Acme", null, ["1337"]))).toEqual({ keywords: '"Acme" 1337', company: "Acme", origin: "FACETED_SEARCH" });
  });
  it("uses the company's own People tab when the page is known", () => {
    expect(peopleAt("Acme", page, recruiterWords)).toBe(`${page}/people/?keywords=recruiter`);
    expect(peopleAt("Acme", page, ["42 & École"])).toBe(`${page}/people/?keywords=42%20%26%20%C3%89cole`);
  });
});
