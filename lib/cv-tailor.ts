// Puts the parts of a CV that prove a role first. It moves the student's own lines and offers facts they already confirmed. It never writes a new claim.
import { type Cv, type Entry, entryText, type Section, shownIn } from "./cv";
import { skillLabel } from "./skills";

export type Proof = { project: string; skills: readonly string[] };
export type Suggestion = { id: string; text: string; why: string; add: { section: "skills"; line: string } | { section: "projects"; entry: Entry } | { section: "contact"; line: string } };
export type Tailored = { contact: string[]; sections: Section[]; moved: string[]; suggestions: Suggestion[] };

const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").includes(b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
export function tailorCv(cv: Cv, wanted: readonly string[], proof: readonly Proof[], accepted: readonly string[] = [], links: readonly string[] = []): Tailored {
  const wants = new Set(wanted), hits = (text: string) => [...shownIn(text)].filter((skill) => wants.has(skill)), all = cv.sections.flatMap((section) => section.entries.map(entryText)).join("\n");
  const moved: string[] = [], shown = new Set(hits(all)), confirmed = [...new Set(proof.flatMap((one) => one.skills))].filter((skill) => wants.has(skill));
  const suggestions: Suggestion[] = [
    ...links.map((link) => link.replace(/^https:\/\/(www\.)?|\/$/g, "")).filter((link) => !cv.contact.links.some((own) => own.includes(link))).map((link): Suggestion => ({ id: `link-${link}`, text: `Add ${link}`, why: "You saved it in your profile, and your CV doesn't show it.", add: { section: "contact", line: link } })),
    ...proof.filter((one) => !same(all, one.project) && one.skills.some((skill) => wants.has(skill))).map((one): Suggestion => { const names = one.skills.filter((skill) => wants.has(skill)).map(skillLabel).join(", ");
      return { id: `project-${one.project}`, text: `Add your project ${one.project}`, why: `You confirmed it shows ${names}. Then add one line on what you built.`, add: { section: "projects", entry: { head: [one.project], lines: [names] } } }; }),
    ...confirmed.filter((skill) => !shown.has(skill)).map((skill): Suggestion => ({ id: `skill-${skill}`, text: `Write ${skillLabel(skill)} in your skills`, add: { section: "skills", line: skillLabel(skill) },
      why: `You confirmed it in ${proof.filter((one) => one.skills.includes(skill)).slice(0, 2).map((one) => one.project).join(" and ")}, and your CV doesn't say it.` })),
  ];
  const sections = cv.sections.map((section): Section => {
    if (section.kind !== "projects" && section.kind !== "experience") return section;
    const ranked = section.entries.map((entry, i) => ({ entry, i, found: hits(entryText(entry)) })).sort((a, b) => b.found.length - a.found.length || a.i - b.i);
    // Jobs keep their dates in order: recruiters read them that way. Projects can go in any order.
    if (section.kind === "experience") return section;
    const first = ranked[0];
    if (first && first.i > 0) moved.push(`${first.entry.head[0] ?? "One project"} is now first, because it shows ${first.found.map(skillLabel).join(", ")}.`);
    return { ...section, entries: ranked.map(({ entry }) => entry) };
  });
  const chosen = suggestions.filter((one) => accepted.includes(one.id)).map((one) => one.add);
  const place = (kind: "skills" | "projects", title: string, entries: Entry[]) => { if (!entries.length) return; const at = sections.findIndex((section) => section.kind === kind);
    if (at < 0) sections.push({ kind, title, entries }); else sections[at] = { ...sections[at], entries: kind === "skills" ? [...sections[at].entries, ...entries] : [...sections[at].entries.slice(0, 1), ...entries, ...sections[at].entries.slice(1)] }; }; // the strongest project stays first
  place("projects", "Projects", chosen.flatMap((one) => one.section === "projects" ? [one.entry] : []));
  const extra = chosen.flatMap((one) => one.section === "skills" ? [one.line] : []);
  place("skills", "Skills", extra.length ? [{ head: [], lines: [extra.join(", ")] }] : []);
  // The section that proves the role best comes right after the introduction.
  const weight = (section: Section) => new Set(section.entries.flatMap((entry) => hits(entryText(entry)))).size, start = sections.filter((section) => section.kind === "summary"), rest = sections.filter((section) => section.kind !== "summary");
  const best = rest.filter((section) => section.kind === "projects" || section.kind === "experience").sort((a, b) => weight(b) - weight(a))[0];
  if (best && weight(best) > 0 && rest[0] !== best) { rest.splice(rest.indexOf(best), 1); rest.unshift(best); moved.push(`${best.title} comes first, because it proves this role best.`); }
  return { contact: [...cv.contact.lines, ...chosen.flatMap((one) => one.section === "contact" ? [one.line] : [])], sections: [...start, ...rest], moved, suggestions };
}
export const cvText = ({ contact, sections }: Pick<Tailored, "contact" | "sections">) => [contact.join("\n"), ...sections.map((section) => [section.title, ...section.entries.flatMap((entry) => [...entry.head, ...entry.lines.map((line) => section.kind === "projects" || section.kind === "experience" ? `- ${line}` : line)])].join("\n"))].filter(Boolean).join("\n\n");
