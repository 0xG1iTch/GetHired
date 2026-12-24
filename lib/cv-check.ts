// The CV score. Fixed rules, so the same CV always gets the same score. It says how clear and well proven a CV is, never the chance of being hired (PROD-11, UX-21).
// What is checked follows what Rezi, Resume Worded, Enhancv, Jobscan and Harvard's career office publish (docs/cv-plan.md, "Where the rules come from").
import { type Cv, dateIn, type Entry, entryText, readCv, sectionsOf, shownIn } from "./cv";
import { roleOfTitle } from "./roles";
import { skillLabel } from "./skills";

export const cvParts = { contact: "Contact details", summary: "Summary", structure: "Order and layout", projects: "Projects and jobs", skills: "Skills list", writing: "Writing", match: "Fit for this target" } as const;
export type CvPart = keyof typeof cvParts;
/** What the file itself tells us. Pasted text has no columns, so that rule is left out and the rest counts for more. */
export type CvFile = { source: "pdf" | "word" | "text"; columns: number | null };
export type Fix = { id: string; part: CvPart; text: string; example?: string; points: number; skill?: string };
/** One project or job, and what a recruiter looks for in it. */
export type EntryCheck = { title: string; date: boolean; tools: boolean; result: boolean; link: boolean; lines: number };
/** A line to write again. `better` keeps the student's words: what only they know stays in [brackets]. */
export type BetterLine = { line: string; where: string; why: string; better: string };
export type CvCheck = { score: number; parts: { part: CvPart; level: number; good: string[]; fixes: Fix[] }[]; fixes: Fix[]; entries: EntryCheck[]; lines: BetterLine[]; shown: string[]; missing: string[] };
type Rule = { id: string; part: CvPart; points: number; got: number; ok: string; fix: string; example?: string; skill?: string };

const verbs = /^(built|build|created?|develop(ed|ing)|design(ed|ing)|implement(ed|ing)|wrote|led|deploy(ed|ing)|automated|improved|reduced|increased|optimi[sz]ed|tested|integrated|configured|managed|set up|added|fixed|migrated|launched|analy[sz]ed|trained|containeri[sz]ed|refactored|maintained|collaborated|solved|made|d[ée]velopp(é|er|ement)|con[çc](u|eption|evoir)|cr[ée](é|e|er|ation)|r[ée]alis(é|er|ation)|mis(e)? en|mettre en|impl[ée]ment(é|er|ation)|d[ée]ploy(é|er)|d[ée]ploiement|automatis(é|er|ation)|am[ée]lior(é|er|ation)|optimis(é|er|ation)|r[ée]dui(t|re)|int[ée]gr(é|er|ation)|configur(é|er|ation)|test(é|er|s)|analys(é|er|e)|g[ée]r(é|er)|gestion|ajout(é|er)?|corrig(é|er)|migr(é|er|ation)|[ée]crit|r[ée]dig(é|er)|encadr(é|er)|particip(é|er|ation)|collabor(é|er|ation))(?!\p{L})/iu;
/** Any past verb is a good start: Delivered, Translated, Encadré. */
const startsWithVerb = (text: string) => verbs.test(text) || /^\p{L}{3,}(?:ed|ée?s?)(?!\p{L})/iu.test(text);
const months = /\b(jan|feb|f[ée]v|mar|apr|avr|may|mai|jun|juin|jul|juil|aug|ao[uû]|sep|oct|nov|dec|d[ée]c)\p{L}*\.? (19|20)\d\d\b/iu, numeric = /\b(0?[1-9]|1[0-2])[/.-](19|20)?\d\d\b/;
const weak = /^(?:worked (?:on|with)|help(?:ed|ing)?(?: to| with| on)?|participated in|(?:was )?responsible for|(?:was )?in charge of|(?:was )?involved in|contributed to|travail(?:l[ée])? sur|particip(?:ation|[ée]) (?:[àa]|aux?)|aid[eé] (?:[àa]|aux?)|responsable d[eu]|charg[ée]e? d[eu]|en charge d[eu])\s+/i;
const person = /^(?:i(?:'ve| have| am|'m)?|we(?: have)?|j['’]ai|je(?: suis)?|nous avons|on a)\s+/i;
const cliches = /\b(hard[- ]?working|team[- ]?player|results?[- ]driven|detail[- ]oriented|fast learner|quick learner|passionate|highly motivated|self[- ]motivated|dynamic|motiv[ée]e?s?|passionn[ée]e?s?|dynamique|s[ée]rieu(?:x|se)|rigoureu(?:x|se)|polyvalente?|esprit d['’][ée]quipe)\b/i;
const personal = /\b(date (?:de naissance|of birth)|n[ée]e? le|born on|[âa]ge ?:|\d\d ans|\d\d years old|c[ée]libataire|mari[ée]e?|marital|nationalit[éy]|cin ?:)/i;
const ratings = /\b\d{1,3} ?%|\b\d ?\/ ?(?:5|10)\b|[★☆●○]{2,}|\b(?:beginner|d[ée]butant|notions|basics)\b/i;
const french = /[éèêàçùœ]|\b(le|la|les|des|du|une?|avec|pour|dans|et|sur|en)\b/i;
const LONG = 38; // words: about two lines on paper, where a recruiter stops reading
const share = (all: string[], test: (line: string) => boolean, enough: number) => all.length ? Math.min(1, all.filter(test).length / all.length / enough) : 0;
const withResult = (text: string) => /\d/.test(text.replace(new RegExp(dateIn, "g"), "")), withTool = (text: string) => shownIn(text).size > 0, count = (text: string) => text.split(/\s+/).filter(Boolean).length;
const some = (list: string[], max = 3) => list.length > max ? `${list.slice(0, max).join(", ")} and ${list.length - max} more` : list.join(", ");
const yearsOf = (text: string) => Math.max(0, ...(text.match(/\b(?:19|20)\d\d\b/g) ?? []).map(Number));

/** What to write instead. It swaps the weak start and asks for what is missing, and never fills in a fact. */
function betterLine(line: string, entry: Entry, first: boolean): Omit<BetterLine, "where"> | null {
  const fr = french.test(line), ask = fr ? "[Développé, testé ou corrigé ?]" : "[Built, tested or fixed?]", why: string[] = [], upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1), lower = (text: string) => /^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
  let better = line.replace(person, "");
  if (better !== line) { better = upper(better); why.push("Leave out I and we."); }
  // "Worked with the team": the team is not what was built, so ask what was.
  if (weak.test(better)) { better = `${ask} ${/^work\w* with /i.test(better) ? "[what?] with " : ""}${better.replace(weak, "")}`; why.push("It hides what you did yourself."); }
  else if (!startsWithVerb(better)) { better = `${ask} ${lower(better)}`; why.push("Start with what you did."); }
  const whole = entryText(entry);
  if (first && !(withTool(whole) && withResult(entry.lines.join(" ")))) better = better.replace(/[\s.;,]+$/, "");
  if (first && !withTool(whole)) { better += fr ? " avec [quel outil ?]" : " with [which tool?]"; why.push("No tool is named."); }
  if (first && !withResult(entry.lines.join(" "))) { better += fr ? ", [résultat : combien d'utilisateurs, de secondes, de tests ?]" : ", [result: how many users, seconds or tests?]"; why.push("No result is given."); }
  if (count(line) > LONG) why.push("Too long: cut it in two.");
  return why.length ? { line, why: why.join(" "), better } : null;
}

/** `role` is the title of the work they aim at, so the summary can be checked against it. */
export function checkCv(text: string, file: CvFile, wanted: readonly string[], confirmed: ReadonlyMap<string, readonly string[]> = new Map(), role: string | null = null): CvCheck {
  const cv: Cv = readCv(text), words = count(text), has = (...kinds: Parameters<typeof sectionsOf>[1][]) => sectionsOf(cv, ...kinds).some((section) => section.entries.length > 0);
  const work = sectionsOf(cv, "experience", "projects").flatMap((section) => section.entries), lines = work.flatMap((entry) => entry.lines).filter((line) => line.length > 15), workText = work.map(entryText).join("\n");
  const dates = sectionsOf(cv, "experience", "projects", "studies").flatMap((section) => section.entries.map(entryText)).join("\n"), kindsOfDate = [months, numeric].filter((one) => one.test(dates)).length;
  const shown = shownIn(text), target = [...new Set(wanted)].slice(0, 10), { email, phone, links, name } = cv.contact;
  const entries: EntryCheck[] = work.filter((entry) => entry.head.length).map((entry) => { const all = entryText(entry); return { title: entry.head[0], date: dateIn.test(all), tools: withTool(all), result: withResult(entry.lines.join(" ")), link: /https?:\/\/|\b[\w-]+\.(?:com|io|dev|app|ma|org|net|me)\b/i.test(all), lines: entry.lines.length }; });
  const part = (test: (entry: EntryCheck) => boolean) => entries.length ? entries.filter(test).length / entries.length : 0, without = (test: (entry: EntryCheck) => boolean) => entries.find((entry) => !test(entry))?.title;
  // A few lines under the name count as a summary, with or without a title.
  const summary = sectionsOf(cv, "summary").flatMap((section) => section.entries.map(entryText)).join(" ") || cv.contact.lines.filter((line) => count(line) >= 10 && !/@/.test(line)).join(" "), top = `${cv.contact.lines.slice(0, 4).join(" ")} ${summary}`;
  const aim = role ? roleOfTitle(role) : null, named = roleOfTitle(top), seeks = /\b(stage|stagiaire|pfe|intern(?:ship)?|alternance|job|emploi|poste|position|cdi|opportunit)/i.test(top);
  const listed = [...shownIn(sectionsOf(cv, "skills").flatMap((section) => section.entries.map(entryText)).join("\n"))], skillText = sectionsOf(cv, "skills").flatMap((section) => section.entries.map(entryText)).join("\n"), unproven = listed.filter((skill) => !shownIn(workText).has(skill));
  const starts = Object.entries(lines.reduce<Record<string, number>>((all, line) => { const verb = line.split(/\s/)[0].toLowerCase(); return { ...all, [verb]: (all[verb] ?? 0) + 1 }; }, {})).find(([, times]) => times >= 4);
  const parts = name?.toLowerCase().split(/[\s'’-]+/).filter((word) => word.length > 2) ?? [], plainMail = (email ?? "").split("@")[0].toLowerCase(), mailHasName = !parts.length || parts.some((word) => plainMail.includes(word.normalize("NFD").replace(/\p{M}/gu, "").slice(0, 5)));
  const sorted = (kind: "experience" | "studies") => sectionsOf(cv, kind).every((section) => { const years = section.entries.map((entry) => yearsOf(entryText(entry))).filter(Boolean); return years.every((year, i) => !i || years[i - 1] >= year); });
  const order = cv.sections.map((section) => section.kind), late = order.findIndex((kind) => kind === "other"), wellOrdered = late < 0 || !order.slice(late).some((kind) => kind === "projects" || kind === "experience" || kind === "skills");
  const cliche = cliches.exec(text)?.[0], wordy = lines.find((line) => count(line) > LONG), weakLine = lines.find((line) => weak.test(line)), meLine = lines.find((line) => person.test(line));
  const rules: Rule[] = [
    { id: "email", part: "contact", points: 4, got: !email ? 0 : mailHasName ? 1 : 0.6, ok: "Your email is there", fix: email ? "Use an email address with your real name in it. It is the first thing people read." : "Add your email address, as text and not as a picture." },
    { id: "phone", part: "contact", points: 4, got: !phone ? 0 : phone.startsWith("+") ? 1 : 0.75, ok: "Your phone number is there", fix: phone ? "Write your number with +212, so a company abroad can call it too." : "Add your phone number. Many recruiters in Morocco call first." },
    { id: "links", part: "contact", points: 3, got: (Number(links.some((link) => link.includes("linkedin"))) + Number(links.some((link) => /git(hub|lab)/.test(link)))) / 2, ok: "Your LinkedIn and GitHub are there", fix: `Add your ${!links.some((link) => link.includes("linkedin")) ? "LinkedIn" : "GitHub"} address, written in full.` },
    { id: "personal", part: "contact", points: 1, got: personal.test(text) ? 0 : 1, ok: "Nothing private that nobody needs", fix: "Leave out your age, nationality and family status. They prove nothing about your work." },
    { id: "summary", part: "summary", points: 3, got: summary ? 1 : 0, ok: "It has a few lines at the top", fix: "Add 2 or 3 lines under your name: who you are, what you look for, and the best thing you built." },
    { id: "aim", part: "summary", points: 3, got: (Number(seeks) + Number(aim ? named?.id === aim.id : !!named)) / 2, ok: "It says what you look for", fix: aim ? `Say near the top that you want this: ${aim.title}, internship or job.` : "Name the kind of work you want near the top, and if it is an internship or a job." },
    { id: "summary-proof", part: "summary", points: 2, got: !summary ? 0 : withTool(summary) && count(summary) <= 70 ? 1 : 0.5, ok: "It is short and names your tools", fix: count(summary) > 70 ? "Cut your summary to 3 lines." : "Name one or two tools you really used in your summary." },
    { id: "text", part: "structure", points: 3, got: Math.min(1, words / 200), ok: "There is enough to read", fix: words < 60 ? "We could read very little text. If your PDF is a picture, export it again from Word, Google Docs or LaTeX." : `Your CV has only ${words} words. Say more about each project.` },
    ...(file.columns === null ? [] : [{ id: "columns", part: "structure" as const, points: 4, got: file.columns > 1 ? 0 : 1, ok: "One column, so a machine reads it in order", fix: "Use one column. Many tools read straight across two columns and mix the lines." }]),
    { id: "titles", part: "structure", points: 4, got: [has("projects", "experience"), has("studies"), has("skills")].filter(Boolean).length / 3, ok: "The section titles are clear", fix: `Give each section a plain title: ${[!has("projects", "experience") && "Projects or Experience", !has("studies") && "Education", !has("skills") && "Skills"].filter(Boolean).join(", ")}.` },
    { id: "order", part: "structure", points: 3, got: (Number(wellOrdered) + Number(sorted("experience") && sorted("studies"))) / 2, ok: "The most useful parts come first", fix: wellOrdered ? "Put your newest job and studies first." : "Move hobbies and certificates to the end, after your projects and skills." },
    { id: "dates", part: "structure", points: 2, got: !dateIn.test(dates) ? 0 : kindsOfDate > 1 ? 0.5 : 1, ok: "The dates are written the same way", fix: kindsOfDate > 1 ? "Write every date the same way, for example 03/2026." : "Add dates to your studies, projects and jobs." },
    { id: "length", part: "structure", points: 2, got: words <= 750 ? 1 : words <= 1100 ? 0.5 : 0, ok: "It fits on one page", fix: "Shorten it to one page. Keep what proves the work you want." },
    { id: "work", part: "projects", points: 3, got: Math.min(1, entries.length / 2), ok: "You show at least two projects or jobs", fix: entries.length ? "Add a second project. For a first internship, projects count as much as jobs." : "Add your projects. For a first internship they count as much as a job." },
    { id: "lines", part: "projects", points: 3, got: part((entry) => entry.lines >= 2 && entry.lines <= 6), ok: "Each one has a few lines", fix: "Give each project 3 to 5 lines: what it does, what you did, the tools, the result.", example: without((entry) => entry.lines >= 2 && entry.lines <= 6) },
    { id: "results", part: "projects", points: 6, got: Math.min(1, lines.filter(withResult).length / 3), ok: "You give results with numbers", fix: "Give a result with a number in at least three lines: users, seconds, tests, teammates.", example: without((entry) => entry.result) },
    { id: "tools", part: "projects", points: 5, got: part((entry) => entry.tools), ok: "Each one names its tools", fix: "Name the tools in every project.", example: without((entry) => entry.tools) },
    { id: "work-dates", part: "projects", points: 2, got: part((entry) => entry.date), ok: "Each one has a date", fix: "Date every project, so a reader sees what is recent.", example: without((entry) => entry.date) },
    { id: "work-links", part: "projects", points: 3, got: entries.some((entry) => entry.link) ? 1 : 0, ok: "A project has its link", fix: "Put the link of the code or the live site next to your best project." },
    { id: "skills", part: "skills", points: 3, got: listed.length ? 1 : 0, ok: "You have a skills list", fix: "Add a Skills section. It is the part a tool reads first." },
    { id: "proven", part: "skills", points: 3, got: listed.length ? Math.min(1, (listed.length - unproven.length) / listed.length / 0.6) : 0, ok: "Your projects prove most of them", fix: unproven.length ? `You list ${some(unproven.map(skillLabel))}, but no project shows ${unproven.length > 1 ? "them" : "it"}. Add a line that does, or remove ${unproven.length > 1 ? "them" : "it"}.` : "List the tools your projects use." },
    { id: "groups", part: "skills", points: 1, got: listed.length <= 8 || (skillText.match(/:/g) ?? []).length >= 2 ? 1 : 0, ok: "It is easy to scan", fix: "Put your skills in groups: Languages, Web, Databases, Tools." },
    { id: "ratings", part: "skills", points: 1, got: ratings.test(skillText) ? 0 : 1, ok: "No stars or percentages", fix: "Leave out stars, percentages and words like beginner. Nobody can check them." },
    { id: "verbs", part: "writing", points: 3, got: share(lines, (line) => startsWithVerb(line), 0.6), ok: "Your lines start with what you did", fix: "Start more lines with what you did: built, tested, deployed.", example: lines.find((line) => !startsWithVerb(line)) },
    { id: "weak", part: "writing", points: 2, got: weakLine ? 0 : 1, ok: "No weak starts like worked on", fix: "Replace worked on, helped and responsible for with what you did yourself.", example: weakLine },
    { id: "person", part: "writing", points: 1, got: meLine ? 0 : 1, ok: "No I or we", fix: "Leave out I and we. Start with the verb.", example: meLine },
    { id: "cliches", part: "writing", points: 2, got: cliche ? 0 : 1, ok: "No empty words", fix: `Remove “${cliche}”. Everyone writes it. A fact from a project says it better.` },
    { id: "repeat", part: "writing", points: 1, got: starts ? 0 : 1, ok: "Your lines don't repeat the same word", fix: `“${starts?.[0]}” starts ${starts?.[1]} lines. Use a more precise word in some of them.` },
    { id: "wordy", part: "writing", points: 1, got: wordy ? 0 : 1, ok: "Your lines are short", fix: "Cut your longest line in two. People read two lines at most.", example: wordy },
    ...target.map((skill): Rule => ({ id: `skill-${skill}`, part: "match", points: 22 / target.length, got: shown.has(skill) ? 1 : 0, skill, ok: skillLabel(skill),
      fix: confirmed.has(skill) ? `Write ${skillLabel(skill)}. You confirmed it${confirmed.get(skill)!.length ? ` in ${confirmed.get(skill)!.slice(0, 2).join(" and ")}` : ""}, but your CV never says it.` : `${skillLabel(skill)} is asked for and your CV doesn't show it. Add it only once you have used it.` })),
  ];
  const total = rules.reduce((sum, rule) => sum + rule.points, 0), level = (all: Rule[]) => all.reduce((sum, rule) => sum + rule.points * rule.got, 0) / all.reduce((sum, rule) => sum + rule.points, 0);
  // What the student can do today comes first: a skill they never used is not a quick fix.
  const fixes = rules.filter((rule) => rule.got < 0.999).map(({ id, part, fix, example, skill, points, got }): Fix => ({ id, part, text: fix, example, skill, points: 100 * points * (1 - got) / total }))
    .sort((a, b) => Number(!!a.skill && !confirmed.has(a.skill)) - Number(!!b.skill && !confirmed.has(b.skill)) || b.points - a.points);
  const again = work.flatMap((entry) => entry.lines.filter((line) => line.length > 15).flatMap((line, i) => { const found = betterLine(line, entry, i === 0); return found ? [{ ...found, where: entry.head[0] ?? "" }] : []; }));
  return {
    score: Math.round(100 * level(rules)), shown: target.filter((skill) => shown.has(skill)), missing: target.filter((skill) => !shown.has(skill)), fixes, entries, lines: again.slice(0, 12),
    parts: (Object.keys(cvParts) as CvPart[]).flatMap((part) => { const own = rules.filter((rule) => rule.part === part); return own.length ? [{ part, level: level(own), good: own.filter((rule) => rule.got >= 0.999).map((rule) => rule.ok), fixes: fixes.filter((fix) => fix.part === part) }] : []; }),
  };
}
