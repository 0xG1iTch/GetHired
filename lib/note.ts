// What someone who worked at a company told the student. Private to its author, never counted or sent to the AI (ARCH-49, UX-24). Sharing it is a separate story, sent to a reviewer.
import { z } from "zod";
import { ownSkills, skillsIn } from "./skills";
import { hasContact, storyLength, storyRoutes } from "./story";

export const noteKinds = ["Internship", "Job", "Freelance work", "They only applied"] as const;
export const noteSkills = 10;
export const NoteInput = z.strictObject({
  toldBy: z.enum(["friend", "heard"]),
  body: z.string().trim().min(2, "Write what they told you first.").max(storyLength)
    .refine((text) => !hasContact(text), "Remove links, emails, @names and phone numbers."),
  kind: z.enum(noteKinds).nullable(),
  route: z.enum(storyRoutes).nullable(),
  skills: z.array(z.string()).max(noteSkills).refine((all) => ownSkills(all, noteSkills) !== null, "One of the skills isn't a skill we can save."),
  year: z.int().min(1990).max(2100).nullable(),
});
export type Note = z.infer<typeof NoteInput>;
export type NoteDetails = Omit<Note, "body" | "toldBy">;
export const noDetails: NoteDetails = { kind: null, route: null, skills: [], year: null };

/** What the text already says, in English or French. Plain rules, no AI, so the text never leaves the page. Unsure means null: then we ask. */
export function detailsIn(text: string, thisYear: number): NoteDetails {
  const has = (pattern: RegExp) => pattern.test(text);
  const years = [...text.matchAll(/\b(?:19|20)\d\d\b/g)].map(([year]) => Number(year)).filter((year) => year >= 1990 && year <= thisYear);
  return {
    kind: has(/\b(intern(ship)?|stagiaire|pfe)\b|(?<!\b(final|first|second|last|next|early|each|this|that|interview) )\bstage\b/i) ? "Internship" : has(/\bfreelanc\w*/i) ? "Freelance work" : has(/\b(cdi|cdd|full[- ]time|permanent contract)\b/i) ? "Job" : null,
    route: has(/\blinkedin\b/i) ? "LinkedIn" : has(/\breferr(al|ed)\b|\brecommand[ée]/i) ? "Someone I know" : has(/\b(career|company|their)('s)? (web)?site\b/i) ? "Company website" : has(/\b(hackathon|forum|job fair|salon)\b/i) ? "Event or forum" : null,
    skills: skillsIn(text).slice(0, noteSkills),
    year: years.at(-1) ?? (has(/\blast year\b|ann[ée]e derni[èe]re/i) ? thisYear - 1 : has(/\bthis year\b|cette ann[ée]e/i) ? thisYear : null),
  };
}
/** The route names of a story, said about someone else. */
export const routeText = (route: string) => ({ "Someone I know": "Someone they knew", "I contacted them": "They wrote to the company" })[route] ?? route;
export const detailKeys = ["kind", "route", "skills", "year"] as const;
export type DetailKey = (typeof detailKeys)[number];
export const missingIn = (details: NoteDetails): DetailKey[] => detailKeys.filter((key) => key === "skills" ? !details.skills.length : details[key] === null);
/** What the student already chose stays. The text only fills the gaps. */
export const filled = (chosen: NoteDetails, found: NoteDetails): NoteDetails => ({
  kind: chosen.kind ?? found.kind, route: chosen.route ?? found.route, year: chosen.year ?? found.year, skills: chosen.skills.length ? chosen.skills : found.skills });
