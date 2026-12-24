// The CV score. Fixed rules, so the same CV always gets the same score. It says how readable and well proven a CV is, never the chance of being hired (PROD-11, UX-21).
import { type Cv, dateIn, readCv, sectionsOf, shownIn } from "./cv";
import { skillLabel } from "./skills";

export const cvParts = { readable: "A machine can read it", complete: "Nothing is missing", proof: "Your lines prove it", match: "It fits this role" } as const;
export type CvPart = keyof typeof cvParts;
/** What the file itself tells us. Pasted text has no columns, so that rule is left out and the rest counts for more. */
export type CvFile = { source: "pdf" | "word" | "text"; columns: number | null };
export type Fix = { id: string; part: CvPart; text: string; example?: string; points: number; skill?: string };
export type CvCheck = { score: number; parts: { part: CvPart; level: number }[]; fixes: Fix[]; shown: string[]; missing: string[] };
type Rule = { id: string; part: CvPart; points: number; got: number; fix: string; example?: string; skill?: string };

const verbs = /^(built|build|created?|develop(ed|ing)|design(ed|ing)|implement(ed|ing)|wrote|led|deploy(ed|ing)|automated|improved|reduced|increased|optimi[sz]ed|tested|integrated|configured|managed|set up|added|fixed|migrated|launched|analy[sz]ed|trained|containeri[sz]ed|refactored|maintained|collaborated|solved|made|d[ée]velopp(é|er|ement)|con[çc](u|eption|evoir)|cr[ée](é|e|er|ation)|r[ée]alis(é|er|ation)|mis(e)? en|mettre en|impl[ée]ment(é|er|ation)|d[ée]ploy(é|er)|d[ée]ploiement|automatis(é|er|ation)|am[ée]lior(é|er|ation)|optimis(é|er|ation)|r[ée]dui(t|re)|int[ée]gr(é|er|ation)|configur(é|er|ation)|test(é|er|s)|analys(é|er|e)|g[ée]r(é|er)|gestion|ajout(é|er)?|corrig(é|er)|migr(é|er|ation)|[ée]crit|r[ée]dig(é|er)|encadr(é|er)|particip(é|er|ation)|collabor(é|er|ation))(?!\p{L})/iu;
const result = /\d/, months = /\b(jan|feb|f[ée]v|mar|apr|avr|may|mai|jun|juin|jul|juil|aug|ao[uû]|sep|oct|nov|dec|d[ée]c)\p{L}*\.? (19|20)\d\d\b/iu, numeric = /\b(0?[1-9]|1[0-2])[/.-](19|20)?\d\d\b/;
const share = (all: string[], test: (line: string) => boolean, enough: number) => all.length ? Math.min(1, all.filter(test).length / all.length / enough) : 0;

export function checkCv(text: string, file: CvFile, wanted: readonly string[], confirmed: ReadonlyMap<string, readonly string[]> = new Map()): CvCheck {
  const cv: Cv = readCv(text), words = text.split(/\s+/).filter(Boolean).length, has = (...kinds: Parameters<typeof sectionsOf>[1][]) => sectionsOf(cv, ...kinds).some((section) => section.entries.length > 0);
  const work = sectionsOf(cv, "experience", "projects"), dated = sectionsOf(cv, "experience", "projects", "studies").flatMap((section) => section.entries.flatMap((entry) => [...entry.head, ...entry.lines]));
  const lines = work.flatMap((section) => section.entries.flatMap((entry) => entry.lines)).filter((line) => line.length > 15);
  const withTool = (line: string) => shownIn(line).size > 0, withResult = (line: string) => result.test(line.replace(new RegExp(dateIn, "g"), ""));
  const dates = dated.join("\n"), kindsOfDate = [months, numeric].filter((one) => one.test(dates)).length, shown = shownIn(text), target = [...new Set(wanted)].slice(0, 10);
  const { email, phone, links } = cv.contact;
  const rules: Rule[] = [
    { id: "text", part: "readable", points: 6, got: Math.min(1, words / 120), fix: "We could read very little text. If your PDF is a picture, export it again from Word, Google Docs or LaTeX." },
    ...(file.columns === null ? [] : [{ id: "columns", part: "readable" as const, points: 6, got: file.columns > 1 ? 0 : 1, fix: "Use one column. Many tools read straight across two columns and mix the lines." }]),
    { id: "titles", part: "readable", points: 5, got: [has("projects", "experience"), has("studies"), has("skills")].filter(Boolean).length / 3, fix: `Give each section a plain title: ${[!has("projects", "experience") && "Projects or Experience", !has("studies") && "Education", !has("skills") && "Skills"].filter(Boolean).join(", ")}.` },
    { id: "dates", part: "readable", points: 5, got: !dateIn.test(dates) ? 0 : kindsOfDate > 1 ? 0.5 : 1, fix: kindsOfDate > 1 ? "Write every date the same way, for example 03/2026." : "Add dates to your studies, projects and jobs." },
    { id: "length", part: "readable", points: 3, got: words <= 750 ? 1 : words <= 1100 ? 0.5 : 0, fix: "Shorten it to one page. Keep what proves the role you want." },
    { id: "email", part: "complete", points: 5, got: email ? 1 : 0, fix: "Add your email address, as text and not as a picture." },
    { id: "phone", part: "complete", points: 3, got: phone ? 1 : 0, fix: "Add your phone number." },
    { id: "links", part: "complete", points: 4, got: links.length ? 1 : 0, fix: "Add your GitHub or LinkedIn address, written in full." },
    { id: "studies", part: "complete", points: 3, got: has("studies") ? 1 : 0, fix: "Add your studies: the school, the dates and the program." },
    { id: "work", part: "complete", points: 3, got: has("projects", "experience") ? 1 : 0, fix: "Add your projects. For a first internship they count as much as a job." },
    { id: "languages", part: "complete", points: 2, got: has("languages") || /\b(fran[çc]ais|french|anglais|english)\b/i.test(text) ? 1 : 0, fix: "Say which languages you speak, and how well." },
    { id: "tools", part: "proof", points: 10, got: share(lines, withTool, 0.6), fix: "Name the tool you used in more lines.", example: lines.find((line) => !withTool(line)) },
    { id: "results", part: "proof", points: 8, got: Math.min(1, lines.filter(withResult).length / 3), fix: "Give a result with a number in at least three lines: users, seconds, tests, teammates.", example: lines.find((line) => !withResult(line)) },
    { id: "verbs", part: "proof", points: 7, got: share(lines, (line) => verbs.test(line), 0.6), fix: "Start more lines with what you did: built, tested, deployed.", example: lines.find((line) => !verbs.test(line)) },
    ...target.map((skill): Rule => ({ id: `skill-${skill}`, part: "match", points: 30 / target.length, got: shown.has(skill) ? 1 : 0, skill,
      fix: confirmed.has(skill) ? `Write ${skillLabel(skill)}. You confirmed it${confirmed.get(skill)!.length ? ` in ${confirmed.get(skill)!.slice(0, 2).join(" and ")}` : ""}, but your CV never says it.` : `${skillLabel(skill)} is asked for and your CV doesn't show it. Add it only once you have used it.` })),
  ];
  const total = rules.reduce((sum, rule) => sum + rule.points, 0), level = (all: Rule[]) => all.reduce((sum, rule) => sum + rule.points * rule.got, 0) / all.reduce((sum, rule) => sum + rule.points, 0);
  return {
    score: Math.round(100 * level(rules)), shown: target.filter((skill) => shown.has(skill)), missing: target.filter((skill) => !shown.has(skill)),
    parts: (Object.keys(cvParts) as CvPart[]).flatMap((part) => { const own = rules.filter((rule) => rule.part === part); return own.length ? [{ part, level: level(own) }] : []; }),
    // What the student can do today comes first: a skill they never used is not a quick fix.
    fixes: rules.filter((rule) => rule.got < 1).map(({ id, part, fix, example, skill, points, got }) => ({ id, part, text: fix, example, skill, points: 100 * points * (1 - got) / total }))
      .sort((a, b) => Number(!!a.skill && !confirmed.has(a.skill)) - Number(!!b.skill && !confirmed.has(b.skill)) || b.points - a.points),
  };
}
