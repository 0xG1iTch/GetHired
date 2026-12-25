const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/["“”«»]/g, " ");
const joined = (text: string) => text.replace(/[\s._/-]+/g, "");
const whole = (word: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}+#])`, "u");
/**
 * Every word typed is somewhere in the text, in any order, with or without accents, quotes, dots or spaces: "nodejs" finds "Node.js" and
 * "fullstack" finds "Full Stack". A word of one or two letters must be a whole word: "ai" is not found in "maintenance".
 */
export const hasWords = (text: string, typed: string) => {
  const said = plain(text), tight = joined(said);
  return plain(typed).split(/\s+/).filter(Boolean).every((word) => word.length <= 2 ? whole(word).test(said)
    : said.includes(word) || (joined(word).length >= 4 && tight.includes(joined(word))));
};
