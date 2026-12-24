import { expect, test } from "vitest";
import { hasWords } from "@/lib/search";

test("a search finds every word, in any order and without accents", () => {
  const offer = "Stagiaire développeur | Atlas Labs | Casablanca | React";
  expect(["react casablanca", "developpeur", "ATLAS  react", ""].map((typed) => hasWords(offer, typed))).toEqual([true, true, true, true]);
  expect(hasWords(offer, "react rabat")).toBe(false);
});
