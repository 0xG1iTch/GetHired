// UX-106: search, narrow and order the one list of stories, whatever their source. Form answers have no year on purpose (SRC-54).
import type { Field } from "./contracts";
import { hasWords } from "./search";

export const origins = { student: "Student stories", team: "Team stories", form: "Student form", demo: "Demo examples" } as const;
export type Origin = keyof typeof origins;
export const kinds = { application: "Applying and interviews", work: "Working there" } as const;
export type Kind = keyof typeof kinds;
export const storySorts = { recommended: "Student stories first", date: "Newest first", company: "Company, A to Z" } as const;
export type StorySort = keyof typeof storySorts;
export type ListedStory = { origin: Origin; kind: Kind; field: Field | null; company: string; year: number | null; text: string };
export type StoryChoice = { q: string; field: Field | ""; kind: Kind | ""; from: Origin | ""; sort: StorySort };

/** An address can hold anything: an unknown value means no filter. */
export const oneOf = <T extends string>(all: Record<T, unknown>, value: unknown): T | "" => typeof value === "string" && Object.hasOwn(all, value) ? value as T : "";

/** `all` arrives in the recommended order. Demo stories stay last in every order, so a made-up one never leads the list. */
export function filterStories<T extends ListedStory>(all: readonly T[], { q, field, kind, from, sort }: StoryChoice): T[] {
  const found = all.filter((s) => (!field || s.field === field) && (!kind || s.kind === kind) && (!from || s.origin === from) && hasWords(`${s.company} ${s.text}`, q));
  const order = (a: T, b: T) => sort === "date" ? (b.year ?? 0) - (a.year ?? 0) : sort === "company" ? a.company.localeCompare(b.company) : 0;
  return found.toSorted((a, b) => Number(a.origin === "demo") - Number(b.origin === "demo") || order(a, b));
}
