const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Every word typed is somewhere in the text, in any order, with or without accents: "react casablanca" finds a React offer in Casablanca. */
export const hasWords = (text: string, typed: string) => { const said = plain(text); return plain(typed).split(/\s+/).every((word) => said.includes(word)); };
