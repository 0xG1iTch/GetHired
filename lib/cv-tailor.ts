// Puts the parts of a CV that prove a role first. It moves the student's own lines and offers facts they already confirmed. It never writes a new claim.
import { type Cv, type Entry, entryText, isContact, type Section, shownIn, siteOf, sitesIn } from "./cv";
import { aRole } from "./roles";
import { skillLabel } from "./skills";

export type Proof = { project: string; skills: readonly string[] };
export type Suggestion = { id: string; text: string; why: string; add: { section: "skills"; line: string } | { section: "projects"; entry: Entry } | { section: "contact"; line: string } | { section: "summary" | "title"; line: string } };
/** Where this CV goes. The role is a simple one from the map, never the offer's raw title. */
export type TailorFor = { role: string; company: string | null; internship: boolean };
export type Tailored = { contact: string[]; sections: Section[]; moved: string[]; suggestions: Suggestion[] };

/** The line under the name when it says what they do or look for. A city stays where it is. */
const aims = /intern|stag|pfe|engineer|ing[ée]nieur|develop|d[ée]velopp|student|[ée]tudiant|analyst|designer|scientist|architect|admin|devops|full.?stack|back.?end|front.?end|cyber|data|software|logiciel/i;
export const isFrench = (cv: Cv) => cv.sections.some((section) => /formation|projets|comp[ée]tences|langues|exp[ée]riences? pro|profil$/i.test(section.title));
/** Two sentences from facts we hold: the school, the target, and one project with skills they confirmed. */
function summaryFor({ role, company, internship }: TailorFor, best: Proof | undefined, fr: boolean): string {
  const tools = best?.skills.slice(0, 3).map(skillLabel).join(", ");
  return fr ? `Études d'informatique à 1337 (réseau 42). Recherche ${internship ? "un stage" : "un poste"}${company ? ` chez ${company}` : ""} : ${role}.${tools ? ` Projet ${best!.project} : ${tools}.` : ""}`
    : `Software engineering student at 1337 (42 Network), looking for ${internship ? "an internship" : "a job"} as ${aRole(role)}${company ? ` at ${company}` : ""}.${tools ? ` Used ${tools} in ${best!.project}.` : ""}`;
}
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").includes(b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
export function tailorCv(cv: Cv, wanted: readonly string[], proof: readonly Proof[], accepted: readonly string[] = [], links: readonly string[] = [], goal: TailorFor | null = null, written: Readonly<Record<string, string>> = {}): Tailored {
  const wants = new Set(wanted), hits = (text: string) => [...shownIn(text)].filter((skill) => wants.has(skill)), all = cv.sections.flatMap((section) => section.entries.map(entryText)).join("\n");
  const moved: string[] = [], shown = new Set(hits(all)), confirmed = [...new Set(proof.flatMap((one) => one.skills))].filter((skill) => wants.has(skill));
  const strongest = [...proof].map((one) => ({ ...one, skills: one.skills.filter((skill) => wants.has(skill)) })).sort((a, b) => b.skills.length - a.skills.length)[0], intro = goal && summaryFor(goal, strongest, isFrench(cv));
  // The line under the name says what they look for. "PFE Internship: Full-stack" keeps its first half.
  const at = Math.max(0, cv.contact.lines.indexOf(cv.contact.name ?? "")), under = cv.contact.lines[at + 1] ?? "", headline = under.length < 100 && !isContact(under) && aims.test(under) ? under : null;
  const fr = isFrench(cv), before = /^([^:|]{3,30}):/.exec(headline ?? "")?.[1] ?? (goal?.internship ? (fr ? "Stage" : "Internship") : null);
  // "Développement back-end" already says Backend developer. In French we name the work, not the person.
  const core = goal?.role.replace(/ developer$/i, "") ?? "", work = goal && (fr && core !== goal.role ? `Développement ${core.toLowerCase()}` : goal.role), title = work && (before ? `${before.trim()}${fr ? " " : ""}: ${work}` : work);
  const sites = sitesIn(cv);
  const suggestions: Suggestion[] = [
    ...(title && cv.contact.lines.length > 0 && !same(headline ?? "", core) ? [{ id: "title", text: headline ? "Name this role under your name" : "Say what you look for, under your name", why: `“${title}”${headline ? `, in place of “${headline}”` : ""}.`, add: { section: "title" as const, line: title } }] : []),
    // Their own summary says more than ours: we only offer one when there is none.
    ...(goal && intro && !cv.sections.some((section) => section.kind === "summary" && section.entries.length > 0) ? [{ id: "summary", text: `Use a summary for ${goal.company ?? `${goal.role.toLowerCase()} work`}`, why: `“${intro}”`, add: { section: "summary" as const, line: intro } }] : []),
    ...links.map((link) => link.replace(/^https:\/\/(www\.)?|\/$/g, "")).filter((link) => !sites.has(siteOf(link))).map((link): Suggestion => ({ id: `link-${link}`, text: /linkedin/.test(link) ? "Add your LinkedIn" : "Add your website", why: `${link}, from your profile.`, add: { section: "contact", line: link } })),
    ...proof.filter((one) => !same(all, one.project) && one.skills.some((skill) => wants.has(skill))).map((one): Suggestion => { const names = one.skills.filter((skill) => wants.has(skill)).map(skillLabel).join(", ");
      return { id: `project-${one.project}`, text: one.project, why: `You confirmed it shows ${names}.`, add: { section: "projects", entry: { head: [one.project, names], lines: [written[one.project]?.trim() ?? ""] } } }; }),
    ...confirmed.filter((skill) => !shown.has(skill)).map((skill): Suggestion => ({ id: `skill-${skill}`, text: `Write ${skillLabel(skill)} in your skills`, add: { section: "skills", line: skillLabel(skill) },
      why: `You confirmed it in ${proof.filter((one) => one.skills.includes(skill)).slice(0, 2).map((one) => one.project).join(" and ")}, and your CV doesn't say it.` })),
  ];
  const wantedFirst = (line: string) => { const [, title = "", list] = /^([^:,]{2,40}:\s*)?(.*)$/.exec(line)!, items = list.split(/\s*,\s*/); return items.length < 3 ? line : title + items.map((item, i) => ({ item, i, hit: hits(item).length > 0 })).sort((a, b) => Number(b.hit) - Number(a.hit) || a.i - b.i).map(({ item }) => item).join(", "); };
  const provenFirst = (entry: Entry): Entry => ({ ...entry, lines: entry.lines.map((line, i) => ({ line, i, found: hits(line).length })).sort((a, b) => b.found - a.found || a.i - b.i).map(({ line }) => line) });
  const sections = cv.sections.map((section): Section => {
    // In a list of skills, the ones this work asks for come first.
    if (section.kind === "skills") return { ...section, entries: section.entries.map((entry) => ({ ...entry, lines: entry.lines.map(wantedFirst) })) };
    if (section.kind !== "projects" && section.kind !== "experience") return section;
    const ranked = section.entries.map((entry, i) => ({ entry, i, found: hits(entryText(entry)) })).sort((a, b) => b.found.length - a.found.length || a.i - b.i);
    // Jobs keep their dates in order: recruiters read them that way. Projects can go in any order.
    if (section.kind === "experience") return section;
    const first = ranked[0];
    if (first && first.i > 0) moved.push(`${first.entry.head[0] ?? "One project"} is now first, because it shows ${first.found.map(skillLabel).join(", ")}.`);
    return { ...section, entries: ranked.map(({ entry }) => provenFirst(entry)) };
  });
  const chosen = suggestions.filter((one) => accepted.includes(one.id)).map((one) => one.add);
  const place = (kind: "skills" | "projects", title: string, entries: Entry[]) => { if (!entries.length) return; const at = sections.findIndex((section) => section.kind === kind);
    if (at < 0) sections.push({ kind, title, entries }); else sections[at] = { ...sections[at], entries: [...sections[at].entries, ...entries] }; }; // after their own
  // A project without a word on what they built proves nothing, so it waits for that line.
  place("projects", "Projects", suggestions.flatMap(({ add }) => add.section === "projects" && add.entry.lines[0] ? [add.entry] : []));
  const summary = chosen.find((one) => one.section === "summary");
  if (summary?.section === "summary") { const at = sections.findIndex((section) => section.kind === "summary"), entries = [{ head: [], lines: [summary.line] }]; if (at < 0) sections.unshift({ kind: "summary", title: isFrench(cv) ? "Profil" : "Profile", entries }); else sections[at] = { ...sections[at], entries }; }
  const extra = chosen.flatMap((one) => one.section === "skills" ? [one.line] : []);
  place("skills", "Skills", extra.length ? [{ head: [], lines: [extra.join(", ")] }] : []);
  // The section that proves the role best comes right after the introduction.
  const weight = (section: Section) => new Set(section.entries.flatMap((entry) => hits(entryText(entry)))).size, start = sections.filter((section) => section.kind === "summary"), late = (section: Section) => section.kind === "other" || section.kind === "languages", rest = [...sections.filter((section) => section.kind !== "summary" && !late(section)), ...sections.filter(late)];
  const best = rest.filter((section) => section.kind === "projects" || section.kind === "experience").sort((a, b) => weight(b) - weight(a))[0];
  if (best && weight(best) > 0 && rest[0] !== best) { rest.splice(rest.indexOf(best), 1); rest.unshift(best); moved.push(`${best.title} comes first, because it proves this role best.`); }
  const top = chosen.find((one) => one.section === "title"), lines = top?.section === "title" ? cv.contact.lines.toSpliced(at + 1, headline ? 1 : 0, top.line) : cv.contact.lines;
  return { contact: [...lines, ...chosen.flatMap((one) => one.section === "contact" ? [one.line] : [])], sections: [...start, ...rest], moved, suggestions };
}
export const cvText = ({ contact, sections }: Pick<Tailored, "contact" | "sections">) => [contact.join("\n"), ...sections.map((section) => [section.title, ...section.entries.flatMap((entry) => [...entry.head, ...entry.lines.map((line) => section.kind === "projects" || section.kind === "experience" ? `- ${line}` : line)])].join("\n"))].filter(Boolean).join("\n\n");
