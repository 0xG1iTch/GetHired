import { expect, test } from "vitest";
import { hasWords } from "@/lib/search";

test("a search finds every word, in any order and without accents", () => {
  const offer = "Stagiaire développeur | Atlas Labs | Casablanca | React";
  expect(["react casablanca", "developpeur", "ATLAS  react", ""].map((typed) => hasWords(offer, typed))).toEqual([true, true, true, true]);
  expect(hasWords(offer, "react rabat")).toBe(false);
});

test("quotes, dots and spaces don't hide a result, and a two-letter word is a whole word", () => {
  const offer = 'Full Stack Developer | Node.js | C++ | Maintenance | AI';
  expect(['"developer"', "nodejs", "fullstack", "full-stack", "ai", "c++"].map((typed) => hasWords(offer, typed))).toEqual([true, true, true, true, true, true]);
  expect(hasWords("Maintenance in Rabat", "ai")).toBe(false);
  expect(hasWords("C++ developer", "c")).toBe(false);
});
