// A company's logo and main colour, from its id or its logo's path. The colours come from scripts/logo-colors.mjs.
import type { CSSProperties } from "react";
import colors from "./logo-colors.json";

const known: Record<string, string> = colors;
const idOf = (company: string) => /^\/logos\/([a-z0-9-]+)\.png$/.exec(company)?.[1] ?? company;
export const logoOf = (companyId: string): string | null => Object.hasOwn(known, companyId) ? `/logos/${companyId}.png` : null;
/** For an element with the class `branded`: a light tint of the company's colour. Without a clear colour it stays a normal card. */
export function brand(company: string | null | undefined): CSSProperties | undefined {
  const id = company ? idOf(company) : "", color = Object.hasOwn(known, id) ? known[id] : "";
  return color ? { "--brand": color } as CSSProperties : undefined;
}
