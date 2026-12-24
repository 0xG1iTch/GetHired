// Which language to write to a company in. It reads the offers' own words and always says why, so the student can disagree.
import type { Job } from "./contracts";
import { word } from "./listing";

export type Language = "fr" | "en";
export type Written = Pick<Job, "title" | "educationText">;
export const languageName = { fr: "French", en: "English" } as const;
const frenchWord = word("stages?|stagiaires?|alternan(?:ce|ts?)|de|des|du|la|les?|et|en|pour|avec|une?|h/f"), englishWord = word("intern(?:ship)?s?|engineer(?:ing)?|developers?|testers?|and|of|the|for|with");

/** French shows in the title or in the quoted study line. That line is sometimes our own English summary, so English counts in the title only. */
export function languageOf({ title, educationText }: Written): Language | null {
  const text = `${title} ${educationText ?? ""}`;
  return /[éèêàçùôîœ]/i.test(text) || frenchWord.test(text) ? "fr" : englishWord.test(title) ? "en" : null;
}
export function suggestLanguage(offers: readonly Written[], title: string | null = null): { language: Language; why: string } {
  const one = offers.find((offer) => offer.title === title), own = one ? languageOf(one) : null;
  if (own) return { language: own, why: own === "fr" ? "This offer is written in French." : "This offer's title is in English." };
  const read = offers.map(languageOf), en = read.filter((l) => l === "en").length, fr = read.filter((l) => l === "fr").length, language = en > fr ? "en" : "fr";
  if (!en && !fr) return { language, why: "None of their offers here shows a language, so this is only our default." };
  return { language, why: offers.length === 1 ? `Their offer here is in ${languageName[language]}.` : `${Math.max(en, fr)} of their ${offers.length} offers here are in ${languageName[language]}.` };
}
