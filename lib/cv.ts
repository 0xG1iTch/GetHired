// Reads the text of a CV into sections. Plain rules, no AI, so a CV never leaves the student's browser and their own private row.
import { skillsIn, skillsShownBy } from "./skills";

export const cvLength = 20000;
export type SectionKind = "contact" | "summary" | "studies" | "experience" | "projects" | "skills" | "languages" | "other";
/** `head` is the title of a project or a job, `lines` what the student wrote under it. */
export type Entry = { head: string[]; lines: string[] };
export type Section = { kind: SectionKind; title: string; entries: Entry[] };
export type Cv = { contact: { name: string | null; email: string | null; phone: string | null; links: string[]; lines: string[] }; sections: Section[] };

const titles: [Exclude<SectionKind, "contact">, RegExp][] = [
  ["summary", /^((professional |career |personal )?(summary|profile|objective)|about( me)?|profil( professionnel)?|objectif( professionnel)?|[àa] propos( de moi)?|r[ée]sum[ée])$/i],
  ["studies", /^((academic )?(education|background)|(ma |mes )?(formations?|[ée]tudes|dipl[ôo]mes)|parcours (acad[ée]mique|scolaire)|academic background)$/i],
  ["experience", /^((professional |work |internship |relevant )?experiences?|work history|employment( history)?|internships?|exp[ée]riences?( professionnelles?)?|parcours professionnel|stages?)$/i],
  ["projects", /^((personal |academic |selected |key |main |school |technical |side )?projects?|projets?( (personnels?|acad[ée]miques?|r[ée]alis[ée]s?|scolaires?|techniques?|principaux))?|r[ée]alisations)$/i],
  ["skills", /^((technical |hard |core |key |computer )?skills|(technical )?(stack|toolbox)|tech stack|technologies|comp[ée]tences( (techniques?|informatiques?|cl[ée]s?))?|outils)$/i],
  ["languages", /^(languages( spoken)?|spoken languages|langues)$/i],
  ["other", /^(interests|hobbies|activities|volunteering|certifications?|certificates?|awards|achievements|references?|soft skills|loisirs|centres? d['’]int[ée]r[êe]ts?|int[ée]r[êe]ts|certificats?|activit[ée]s?( associatives)?|b[ée]n[ée]volat|vie associative|qualit[ée]s|savoir[- ][êe]tre|r[ée]f[ée]rences)$/i],
];
const bullet = /^\s*(?:[•●▪◦‣∙·*➢➤►✓–—-]|o(?=\s))\s+/;
export const dateIn = /\b(?:19|20)\d\d\b|\b(?:0?[1-9]|1[0-2])\/\d{2,4}\b/;
const clean = (line: string) => line.replace(/[\u00a0\u2000-\u200b\ufeff]/g, " ").replace(/\s+/g, " ").trim();

/** "E D U C A T I O N", "Skills & Languages:" and "— PROJECTS —" are titles too. */
function titleOf(line: string): Exclude<SectionKind, "contact"> | null {
  let text = line.replace(/^[^\p{L}]+|[^\p{L})]+$/gu, "");
  if (/^(\p{L} ){3,}\p{L}$/u.test(text)) text = text.replaceAll(" ", "");
  if (!text || text.length > 45) return null;
  for (const part of [text, text.split(/\s*(?:&|\/|,| and | et )\s*/i)[0]]) for (const [kind, name] of titles) if (name.test(part)) return kind;
  return null;
}
function entriesOf(lines: string[]): Entry[] {
  const entries: Entry[] = [];
  for (const line of lines) {
    const now = entries.at(-1), isBullet = bullet.test(line), text = line.replace(bullet, "");
    if (isBullet) { if (now) now.lines.push(text); else entries.push({ head: [], lines: [text] }); }
    // A wrapped line goes on with the one before it. 42 projects start in lowercase too (ft_irc, minishell), so a date, a separator or a lone name starts a new one.
    else if (now?.lines.length && /^[\p{Ll}(&,;]/u.test(text) && !dateIn.test(text) && !/^\S*_|^\S+\s*[:|–—-]\s|^\S+( \S+)?$/.test(text)) now.lines.push(`${now.lines.pop()} ${text}`);
    else if (now && !now.lines.length && now.head.length < 2 && !(dateIn.test(text) && now.head.some((head) => dateIn.test(head)))) now.head.push(text);
    else entries.push({ head: [text], lines: [] });
  }
  return entries;
}
export const linesOf = (text: string): string[] => text.replace(/\r/g, "").split("\n").map(clean).filter(Boolean);

export function readCv(text: string): Cv {
  const top: string[] = [], found: { kind: SectionKind; title: string; lines: string[] }[] = [];
  for (const line of linesOf(text)) {
    const kind = titleOf(line);
    if (kind) found.push({ kind, title: line.replace(/\s*:$/, ""), lines: [] }); else (found.at(-1)?.lines ?? top).push(line);
  }
  const links = [...new Set((text.match(/(?:https?:\/\/)?(?:www\.)?(?:[a-z]{2,3}\.)?(?:linkedin\.com\/in\/|github\.com\/|gitlab\.com\/)[^\s|,;)]+|https?:\/\/[^\s|,;)]+/gi) ?? []).map((link) => link.replace(/[.\/]+$/, "")))];
  const name = top.find((line) => /^[\p{L}][\p{L}'’. -]{3,45}$/u.test(line) && line.includes(" ")) ?? null;
  return { contact: { name, email: /[\w.+-]+@[\w-]+\.[\w.-]*\w/.exec(text)?.[0] ?? null, phone: /(?:\+|\b0)\d[\d .()-]{7,}\d/.exec(text)?.[0] ?? null, links, lines: top },
    // Skills, languages and a summary are lists of lines: cutting them into entries would only guess.
    sections: found.map(({ lines, ...section }) => ({ ...section, entries: ["experience", "projects", "studies"].includes(section.kind) ? entriesOf(lines) : lines.length ? [{ head: [], lines: lines.map((line) => line.replace(bullet, "")) }] : [] })) };
}
export const entryText = (entry: Entry) => [...entry.head, ...entry.lines].join("\n");
export const sectionsOf = (cv: Cv, ...kinds: SectionKind[]) => cv.sections.filter((section) => kinds.includes(section.kind));
/** Skills a text shows, with the general skill behind a precise tool: React also shows JavaScript. */
export const shownIn = (text: string): Set<string> => new Set(skillsIn(text).flatMap(skillsShownBy));
