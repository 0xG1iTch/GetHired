import { expect, test } from "vitest";
import { addText, pictureProblem, readingScale, tidyText } from "@/lib/picture-text";

test("takes PNG, JPEG and WebP pictures up to 10 MB, and says what to do otherwise", () => {
  for (const type of ["image/png", "image/jpeg", "image/webp"]) expect(pictureProblem({ type, size: 10 * 1024 * 1024 })).toBeNull();
  expect(pictureProblem({ type: "image/heic", size: 1 })).toContain("PNG, JPEG or WebP");
  expect(pictureProblem({ type: "application/pdf", size: 1 })).toContain("PNG, JPEG or WebP");
  expect(pictureProblem({ type: "image/png", size: 10 * 1024 * 1024 + 1 })).toContain("over 10 MB");
});
test("enlarges a small screenshot at most twice and makes a huge picture smaller, up to 8 million pixels", () => {
  expect(readingScale(800, 600)).toBe(2);
  const huge = readingScale(8000, 6000);
  expect(huge).toBeLessThan(1);
  expect(8000 * huge * 6000 * huge).toBeCloseTo(8_000_000, 0);
  expect(readingScale(595, 842, 3)).toBe(3); // a PDF page is 595 by 842 points
});
test("tidies the text without touching its words", () => {
  expect(tidyText("Développeur  web\r\n\n\n\n| —\n© Maîtriser React\ne Écrire des tests\n» 3 mois\n+ Docker\n\f")).toBe("Développeur  web\n\n• Maîtriser React\n• Écrire des tests\n• 3 mois\n• Docker");
  expect(tidyText("e-mail : stage@example.com\n+ 212 600 000 000\n« Chez nous »")).toBe("e-mail : stage@example.com\n+ 212 600 000 000\n« Chez nous »"); // no bullet here
  expect(tidyText("~ | —\n")).toBe("");
});
test("adds the text under what the student already has, within the size of the box", () => {
  expect(addText("", "Stage PFE")).toBe("Stage PFE");
  expect(addText("Page 1\n", "Page 2")).toBe("Page 1\n\nPage 2");
  expect(addText("a".repeat(11_999), "bb")).toHaveLength(12_000);
});
