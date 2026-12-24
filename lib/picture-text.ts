// The plain rules around reading a picture: which files we take, at what size we read them, and how the text is tidied.
export const pictureTypes = ["image/png", "image/jpeg", "image/webp"];
const largest = 10 * 1024 * 1024, pixels = 8_000_000; // 8 million pixels fit in every phone's canvas

export function pictureProblem(file: { type: string; size: number }): string | null {
  if (!pictureTypes.includes(file.type)) return "Choose a PNG, JPEG or WebP picture.";
  return file.size > largest ? "This picture is over 10 MB. Take a screenshot of the text only, or paste the text." : null;
}
/** A small screenshot is read better when enlarged, and a huge photo is made smaller first. */
export const readingScale = (width: number, height: number, most = 2) => Math.min(most, Math.sqrt(pixels / (width * height)));

/** Keeps the words as they were read. Only empty noise goes: icons and borders read as symbols, and a bullet read as "e", "©" or "»". */
export const tidyText = (text: string) => text.normalize("NFC").replace(/\r|\f/g, "").split("\n")
  .map((line) => line.trim().replace(/^(?:[e©¢°*·●•»] +(?=\p{Lu}|\d)|\+ +(?=\p{Lu}))/u, "• "))
  .filter((line) => !line || /[\p{L}\d]/u.test(line)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
/** Under what is already in the box, so an offer can come from two screenshots and nothing typed is lost. */
export const addText = (now: string, more: string) => [now.trim(), more].filter(Boolean).join("\n\n").slice(0, 12000);
