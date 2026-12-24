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
  ["projects", /^((personal |academic |selected |key |main |school |technical |side )?projects?|projets?( (personnels?|acad[ée]miques?|r[ée]alis[ée]s?|scolaires?|techniques?|principaux))?|r[ée]alisations|hackathons?( projects?)?)$/i],
  ["skills", /^((technical |hard |core |key |computer )?skills|(technical )?(stack|toolbox)|tech stack|technologies|comp[ée]tences( (techniques?|informatiques?|cl[ée]s?))?|outils)$/i],
  ["languages", /^(languages( spoken)?|spoken languages|langues)$/i],
  ["other", /^(interests|hobbies|activities|volunteering|certifications?|certificates?|awards|achievements|references?|soft skills|loisirs|centres? d['’]int[ée]r[êe]ts?|int[ée]r[êe]ts|certificats?|activit[ée]s?( associatives)?|b[ée]n[ée]volat|vie associative|qualit[ée]s|savoir[- ][êe]tre|r[ée]f[ée]rences)$/i],
];
const bullet = /^\s*(?:[•●▪◦‣∙·*➢➤►✓–—-]|o(?=\s))\s+/;
export const dateIn = /\b(?:19|20)\d\d\b|\b(?:0?[1-9]|1[0-2])\/\d{2,4}\b/;
/** An address on a line: a page, a profile, a repository or an email. */
export const address = /(https?:\/\/[^\s|,;)]+|[\w.+-]+@[\w-]+\.[\w.-]*\w|\b(?!socket\.io|asp\.net)(?:[a-z0-9-]+\.)+(?:com|dev|io|fr|ma|org|net|me|app|tech)\b(?:\/[^\s|,;)]*)?)/;
const phoneIn = /(?:\+|\b0)\d[\d .()-]{7,}\d/;
export const isContact = (line: string) => address.test(line) || phoneIn.test(line);
export const siteOf = (link: string) => /(linkedin|github|gitlab)\.com/i.exec(link)?.[1].toLowerCase() ?? "site";
/** The sites a CV already gives for its owner. A repository isn't a profile. */
export const sitesIn = (cv: Cv) => new Set([...cv.contact.links.filter((link) => siteOf(link) !== "site"), ...cv.contact.lines.flatMap((line) => line.split(address).filter((part, i) => i % 2 && !part.includes("@")))]
  .filter((link) => !/git(?:hub|lab)\.com\/[^/]+\/./.test(link)).map(siteOf));
export const contactKinds = ["email", "phone", "linkedin", "github"] as const;
export type ContactKind = (typeof contactKinds)[number];
export const missingContact = (cv: Cv): ContactKind[] => { const sites = sitesIn(cv); return contactKinds.filter((kind) => kind === "email" || kind === "phone" ? !cv.contact[kind] : !sites.has(kind)); };
/** Puts new contact details on the line that already holds some, or under the name. */
export function addContact(body: string, added: string[]): string {
  const lines = body.split("\n"), at = lines.slice(0, 15).findIndex(isContact), name = lines.findIndex((line) => line.trim());
  if (at < 0) lines.splice(name + 1, 0, added.join(" | ")); else lines[at] = `${lines[at].trimEnd()} | ${added.join(" | ")}`;
  return lines.join("\n");
}
const month = "(?:jan|feb|f[ée]v|mar|apr|avr|may|mai|jun|juin|jul|juil|aug|ao[ûu]t|sep|oct|nov|dec|d[ée]c)\\p{L}*\\.?", moment = `(?:(?:${month}\\s+)?(?:19|20)\\d\\d|(?:0?[1-9]|1[0-2])/\\d{2,4}|present|pr[ée]sent|today|now|current|ongoing|aujourd['’]hui|en cours)`;
const dateAtEnd = new RegExp(`[\\s,|·(–—-]+(?:from |since |depuis |de )?((?:(?:${month}|${moment})\\s*(?:[–—-]|to|à|au)\\s*)?${moment})\\)?$`, "iu");
/** "Minishell, 2025" and "Backend intern 06/2025 - 09/2025": the title, and the date a CV shows on the right. */
export function splitDate(line: string): { title: string; date: string | null } { const found = dateAtEnd.exec(line); return found?.index ? { title: line.slice(0, found.index), date: found[1] } : { title: line, date: null }; }
const titled = (text: string) => dateAtEnd.test(text) || /^\(?(?:\p{L}{3,9}\.?\s+)?(?:19|20)\d\d\b/u.test(text) || (dateIn.test(text) && text.length <= 60), alone = /^\S+( \S+)?(?<![.)])$/;
const clean = (line: string) => line.replace(/[\u00a0\u2000-\u200b\ufeff]/g, " ").replace(/\s+/g, " ").trim();

/** "E D U C A T I O N", "Skills & Languages:" and "— PROJECTS —" are titles too. */
function titleOf(line: string): Exclude<SectionKind, "contact"> | null {
  let text = line.replace(/^[^\p{L}]+|[^\p{L})]+$/gu, "");
  if (/^(\p{L} ){3,}\p{L}$/u.test(text)) text = text.replaceAll(" ", "");
  if (!text || text.length > 45 || /[.,;]$|\p{L}.*\d/u.test(line)) return null; // the end of a sentence is no title, and "School project, team of 5" is a project
  for (const part of [text, text.split(/\s*(?:&|\/|,| and | et )\s*/i)[0]]) for (const [kind, name] of titles) if (name.test(part)) return kind;
  return null;
}
/** An address we put back in place of "source" makes its line longer than it was on the page. */
const widthOf = (line: string) => line.replace(/\S+\.\w+\/\S+/g, "source").length;
/** A PDF cuts a sentence where the page ends: a line as wide as the page, without a full stop, goes on in the next one. */
function unwrap(lines: string[], width: number): string[] {
  const full = width > 160 ? Infinity : Math.max(60, width * 0.85), all: string[] = [];
  lines.forEach((line, i) => { const before = all.at(-1);
    if (before && widthOf(lines[i - 1]) >= full && !/[.!?]$/.test(before) && !dateAtEnd.test(before) && !bullet.test(line) && !titled(line) && !alone.test(line) && !/^\p{Lu}[^:,.]{1,40}:\s/u.test(line)) all[all.length - 1] = `${before} ${line}`; else all.push(line); });
  return all;
}
/** "School project, team of 5 (May 2026)" describes the title above it, which can have a date too. */
const under = /[,·|].*\([^()]*\b20\d\d\)$/;
function entriesOf(lines: string[], kind: SectionKind): Entry[] {
  const entries: Entry[] = [], bullets = lines.some((line) => bullet.test(line));
  for (const line of lines) {
    const now = entries.at(-1), isBullet = bullet.test(line), text = line.replace(bullet, "");
    if (isBullet) { if (now) now.lines.push(text); else entries.push({ head: [], lines: [text] }); }
    // A wrapped line goes on with the one before it. 42 projects start in lowercase too (ft_irc, minishell), so a date, a separator or a lone name starts a new one.
    else if (now?.lines.length && /^[\p{Ll}(&,;]/u.test(text) && !dateIn.test(text) && !/^\S*_|^\S+\s*[:|–—-]\s|^\S+( \S+)?$/.test(text)) now.lines.push(`${now.lines.pop()} ${text}`);
    // Without bullets, what follows a dated title is what they wrote about it. A job keeps its second line in the title: it names the company.
    else if (now && !bullets && (kind !== "experience" || now.head.length > 1) && now.head.some(titled) && !titled(text) && !alone.test(text)) now.lines.push(text);
    else if (now && !now.lines.length && now.head.length < (bullets ? 4 : 2) && (!(titled(text) && now.head.some(titled)) || under.test(text))) now.head.push(text);
    else entries.push({ head: [text], lines: [] });
  }
  return entries;
}
export const linesOf = (text: string): string[] => text.replace(/\r/g, "").split("\n").map(clean).filter(Boolean);

/** What a CV writes above the contact details: never the name. */
const label = /^\W*(?:contacts?(?: (?:me|details|info(?:rmation)?))?|coordonn[ée]es|curriculum vitae|cv|r[ée]sum[ée])\W*$/i;
export function readCv(text: string): Cv {
  const top: string[] = [], found: { kind: SectionKind; title: string; lines: string[] }[] = [];
  for (const line of linesOf(text)) {
    const kind = titleOf(line);
    if (kind) found.push({ kind, title: line.replace(/\s*:$/, ""), lines: [] }); else if (found.length || (!label.test(line) && /[\p{L}\d]/u.test(line))) (found.at(-1)?.lines ?? top).push(line);
  }
  const width = Math.max(0, ...found.flatMap(({ lines }) => lines.map(widthOf)));
  const links = [...new Set((text.match(/(?:https?:\/\/)?(?:www\.)?(?:[a-z]{2,3}\.)?(?:linkedin\.com\/in\/|github\.com\/|gitlab\.com\/)[^\s|,;)]+|https?:\/\/[^\s|,;)]+/gi) ?? []).map((link) => link.replace(/[.\/]+$/, "")))];
  const name = top.find((line) => /^[\p{L}][\p{L}'’. -]{3,45}$/u.test(line) && line.includes(" ")) ?? /^\p{Lu}[\p{L}'’.-]+(?: \p{Lu}[\p{L}'’.-]*){1,3}(?= (?:e-?mail|mobile|phone|t[ée]l)\b)/iu.exec(top[0] ?? "")?.[0] ?? null; // or "Sara Example Email: …"
  return { contact: { name, email: /[\w.+-]+@[\w-]+\.[\w.-]*\w/.exec(text)?.[0] ?? null, phone: phoneIn.exec(text)?.[0] ?? null, links, lines: top },
    // Skills, languages and a summary are lists of lines: cutting them into entries would only guess.
    sections: found.map(({ lines, ...section }) => ({ ...section, entries: ["experience", "projects", "studies"].includes(section.kind) ? entriesOf(unwrap(lines, width), section.kind) : lines.length ? [{ head: [], lines: (section.kind === "summary" && !lines.some((line) => bullet.test(line)) ? [lines.join(" ")] : unwrap(lines, width)).map((line) => line.replace(bullet, "")) }] : [] })) };
}
export const entryText = (entry: Entry) => [...entry.head, ...entry.lines].join("\n");
export const sectionsOf = (cv: Cv, ...kinds: SectionKind[]) => cv.sections.filter((section) => kinds.includes(section.kind));
/** Skills a text shows, with the general skill behind a precise tool: React also shows JavaScript. */
export const shownIn = (text: string): Set<string> => new Set(skillsIn(text).flatMap(skillsShownBy));
