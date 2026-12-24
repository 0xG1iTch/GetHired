import { expect, test } from "vitest";
import { languageOf, suggestLanguage } from "@/lib/language";
const offer = (title: string, educationText: string | null = null) => ({ title, educationText });

test("the language comes from the offer's own words, and our English summaries never count as English", () => {
  expect(languageOf(offer("Stagiaire PFE Software Engineer"))).toBe("fr");
  expect(languageOf(offer("QA & Test Engineer", "Bac+5 en ingénierie logicielle"))).toBe("fr");
  expect(languageOf(offer("PFE Intern | Embedded Software Engineer", "Engineering school student"))).toBe("en");
  expect(languageOf(offer("Data Analyst, Mapping", "Asks for proven Python skills"))).toBeNull();
});
test("the chosen offer decides first, then the company's other offers, and a default says it is one", () => {
  const offers = [offer("Stage PFE Java"), offer("Développeur Python"), offer("Software Engineer Intern")];
  expect(suggestLanguage(offers, "Software Engineer Intern")).toEqual({ language: "en", why: "This offer's title is in English." });
  expect(suggestLanguage(offers)).toEqual({ language: "fr", why: "2 of their 3 offers here are in French." });
  expect(suggestLanguage([])).toMatchObject({ language: "fr", why: expect.stringContaining("only our default") });
});
