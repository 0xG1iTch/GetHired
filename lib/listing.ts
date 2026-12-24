// What a pasted text is, and what plain rules can read in it for sure. No AI and no server code, so it also runs in the browser.
// Nothing is guessed: what the text doesn't say stays empty, and `missingIn` asks for it.
import { emailIn } from "./apply";
import { cityIn, findCity } from "./cities";
import { roleBySkills, roleOfTitle } from "./roles";
import { skillsIn } from "./skills";

const one = (text: string) => text.replace(/\s+/g, " ").trim();
const bare = (line: string) => one(line.replace(/[\p{Extended_Pictographic}\uFE0F\u20E3\u200D]/gu, " "));
const linesOf = (text: string) => text.split(/\n+/).map(bare).filter(Boolean);
const key = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** Whole words, also beside an accent: \b would end "confirmé" one letter early. */
export const word = (source: string, flags = "iu") => new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, flags);

// ---- What the text is ----

export type ListingKind = "offer" | "several" | "talent-pool" | "event" | "company-list" | "not-offer";
const firm = word("recrut\\p{L}*|hiring|nous (?:recherchons|cherchons|embauchons)|we(?:'re|’re| are) looking for|we need an?|offre d['’ ]?emploi|offre de stage|type de contrat|cdi|cdd|profil recherch[ée]|job (?:description|title|overview)|stagiaires?|internship|envoye[rz] (?:votre|leur|vos|nous votre) (?:cv|candidature)|your cv|main responsibilities");
const loose = word("stages?|pfe|postes?|missions?|profils?|qualifications?|requirements?|responsibilit\\p{L}*|responsabilit\\p{L}*|candidatures?|candidat\\p{L}*|cv|salaire|salary|expertise required|apply (?:now|with|on|here)");
export const eventWord = word("hackath?ons?|ideathons?|datathons?|conf[ée]rences?|summits?|sommets?|meet-?ups?|webinars?|webinaires?|workshops?|ateliers?|bootcamps?|salons?|forums?|exhibitions?|exhibiting|expo|ctf|capture the flag|comp[ée]titions?|concours|devfest|(?:job|career) fairs?|open days?|[ée]dition of");
const pool = word("candidatures? spontan[ée]es?|communaut[ée] de talents|talent (?:community|pool|network)|vivier de (?:talents|candidats)|(?:spontaneous|general|open) application");
const companyList = word("hiring list|companies (?:that are )?hiring|entreprises qui recrutent|liste d['’]entreprises");

export function kindOf(text: string): ListingKind {
  const lines = linesOf(text), top = lines.slice(0, 8).join("\n"), head = lines.slice(0, 3).join("\n");
  if (companyList.test(top) || lines.filter((line) => /^.{2,50} - .{6,110}\([^)]*\)$/.test(line)).length >= 8) return "company-list";
  if (pool.test(top)) return "talent-pool";
  if (eventWord.test(text) && !firm.test(text) || eventWord.test(head) && daysIn(text).length > 0 && !word("cdi|cdd|stagiaires?|type de contrat|profil recherch[ée]").test(text)) return "event";
  if (rolesIn(text).length > 1) return "several";
  return firm.test(text) || loose.test(text) || header(lines) ? "offer" : "not-offer";
}

/** Several roles in one post, each with the post's company, city and link, so one of them can be read like any offer. */
export function rolesIn(text: string): { title: string; text: string }[] {
  const lines = text.split(/\n+/).map(one).filter(Boolean), at: number[] = [];
  lines.forEach((line, i) => { const n = /^(\d{1,2})(?:\uFE0F?\u20E3|[.)])\s*\S.{2,110}$/u.exec(line)?.[1]; if (n && Number(n) === at.length + 1) at.push(i); });
  if (at.length < 2 || !word("(?:les |nos )?(?:postes|profils|positions|roles|openings|offres|opportunit\\p{L}*)").test(lines.slice(Math.max(0, at[0] - 6), at[0]).join("\n"))) return [];
  const foot = lines.findIndex((line, i) => i > at.at(-1)! && /https?:\/\/|candidature|postuler|apply/i.test(line)), end = foot < 0 ? lines.length : foot;
  const shared = lines.slice(0, at[0]).filter((line) => /[:：]/.test(line) && !eventWord.test(line)), links = foot < 0 ? [] : lines.slice(foot).filter((line) => /https?:\/\/|@/.test(line)).slice(0, 2);
  return at.map((from, i) => {
    const title = cleanTitle(lines[from].replace(/^\d{1,2}(?:\uFE0F?\u20E3|[.)])\s*/u, ""));
    return { title, text: [`Job title: ${title}`, ...shared.filter((line) => !/recrut/i.test(line)), ...lines.slice(from + 1, at[i + 1] ?? end), ...links].join("\n") };
  });
}

// ---- Dates, for events ----

const months = ["jan(?:uary|vier)?", "f[ée]b(?:ruary)?|f[ée]v(?:rier)?", "mar(?:ch|s)?", "a(?:pril|vril|pr|vr)", "ma(?:y|i)", "ju(?:ne|in)", "jul(?:y)?|juil(?:let)?", "aug(?:ust)?|ao[uû]t", "sep(?:t(?:ember|embre)?)?", "oct(?:ober|obre)?", "nov(?:ember|embre)?", "d[ée]c(?:ember|embre)?"];
const month = `(${months.join("|")})\\.?`, nth = "(?:st|nd|rd|th|er)?", span = `(?:\\s*(?:-|–|—|to|au|et|and|&)\\s*(\\d{1,2})${nth})?`;
const monthFirst = word(`${month}\\s+(\\d{1,2})${nth}${span}(?:,?\\s+(20\\d\\d))?`, "giu"), dayFirst = word(`(\\d{1,2})${nth}${span}\\s+${month}(?:,?\\s+(20\\d\\d))?`, "giu");
const monthOf = (name: string) => months.findIndex((m) => new RegExp(`^(?:${m})\\.?$`, "i").test(name));
const iso = (year: number, m: number, day: number) => { const d = new Date(Date.UTC(year, m, day)); return d.getUTCMonth() === m ? d.toISOString().slice(0, 10) : null; };
/** Every day a text names, in order. Without a year it is the next time that day comes. */
export function daysIn(text: string, today = new Date().toISOString().slice(0, 10)): string[] {
  const found = [...[...text.matchAll(monthFirst)].map((m) => [m[1], m[2], m[3], m[4]]), ...[...text.matchAll(dayFirst)].map((m) => [m[3], m[1], m[2], m[4]])].flatMap(([name, from, to, year]) => {
    const m = monthOf(name), at = (day: string) => { const y = Number(year ?? today.slice(0, 4)), date = iso(y, m, Number(day)); return date && !year && date < today ? iso(y + 1, m, Number(day)) : date; };
    return [at(from), ...(to ? [at(to)] : [])];
  });
  return [...new Set(found.filter((day) => day !== null))].sort();
}

// ---- What an offer says ----

const buttons = /^(?:apply (?:with|on|now)|easy apply|postuler|candidature simplifi[ée]e|job details|full job description|d[ée]tails de l['’]emploi)/i;
/** The top of a page copied from a job site: title, company, city, then its buttons. */
function header(lines: readonly string[]) {
  const at = lines.slice(0, 9).findIndex((line) => buttons.test(line));
  const top = at > 0 ? lines.slice(0, at).filter((line) => /\p{L}{2}/u.test(line)) : [];
  return top.length > 1 ? { title: top[0], company: top[1], place: top.slice(2).join(", ") } : null;
}
const labelled = (lines: readonly string[], names: string) => { const found = new RegExp(`^(?:${names})\\s*[:：]\\s*(\\S.{0,140})$`, "i"); return lines.flatMap((line) => found.exec(line)?.[1].trim() ?? []); };

const work = word("ing[ée]nieure?s?|engineers?|d[ée]velopp?eu\\p{L}*|developers?|technicien\\p{L}*|technicians?|stagiaires?|interns?|internship|stage|consultante?s?|analystes?|analysts?|administrat\\p{L}+|designers?|architecte?s?|scientists?|programmeu\\p{L}*|programmers?|testeu\\p{L}*|testers?|chef de projet|project manager|agents?|assistante?s?|charg[ée]e?s? d\\p{L}*|conseill\\p{L}+|sp[ée]cialist\\p{L}*|experts?|managers?|responsables?|lead|op[ée]rat\\p{L}+|researchers?|chercheu\\p{L}*");
const lead = /^(?:offre d['’ ]?(?:emploi|stage)|candidature|recrutement|nous recrutons|urgent|we(?:'|’)?re hiring|we are hiring|hiring|job offer)\s*[|:–—-]\s*/i;
/** The role alone: no emoji, no "(H/F)", and no city or company behind a dash. */
export function cleanTitle(raw: string, company = ""): string {
  let title = one(bare(raw).replace(/\((?:e|s|es|ne|se|euse|rice|trice)\)/gi, "").replace(/_+/g, " ").replace(/\(?\s*(?<!\p{L})[hfm] ?\/ ?[hfm](?: ?\/ ?[xd])?(?!\p{L})\s*\)?/giu, " ")).replace(lead, "");
  const outside = (part: string) => !!findCity(part) || /^(?:remote|t[ée]l[ée]travail|hybride?|on[- ]?site|maroc|morocco)$/i.test(part.trim()) || (!!company && key(part) === key(company));
  for (let m; (m = /^(.{4,}?)\s*(?:\s[–—|-]\s|,\s|\s@\s)([^–—|,]+)$/.exec(title)) && outside(m[2]);) title = m[1];
  title = title.replace(/^[\s\-–—|:•→]+|[\s\-–—|:•→!.,]+$/g, "").slice(0, 140);
  if (title.length > 4 && title === title.toUpperCase()) title = title.split(" ").map((w) => w.length > 3 ? w.toLowerCase() : w).join(" ");
  return title.charAt(0).toUpperCase() + title.slice(1);
}

const hires = [/(?:recrut(?:e|ons|ent)|recherch(?:e|ons|ent)|cherch(?:e|ons|ent)|embauch(?:e|ons|ent))\s+(?:actuellement\s+|activement\s+)?(?:une?|des|plusieurs|son|sa|ses|\d+)\s+(.+)/gi,
  /\b(?:hiring|looking for|seeking|recruiting|we need)\s+(?:an?|our|\d+)\s+(.+)/gi, /\b[Aa]s an?\s+([A-Z][^,.]+?),?\s+(?:specializ|you(?:'ll|’ll| will)|based)/g];
const until = /\s*[,;:.!?(—–|]|\s-\s|\s(?:pour|afin|qui|dont|titulaires?|motiv[ée]e?s?|passionn[ée]e?s?|souhaitant|disposant|ayant|dans|chez|au|[àa]|bas[ée]e?s?|avec|with|who|that|to|for|in|at|based|specializing|join|and)\s/i;
const nobody = /^(?:nouveaux? |de nouveaux |new )?(?:profils?|personnalit|candidat|personnes?|talents?|collaborat|people|person|someone|leaders?|innovators?|[ée]tudiant|students?|jeunes?|[ée]quipes?|team|passionate|motivated|talented)/i;
/** "recrute un Technicien réseau pour…", "We need a Data Engineer who…". */
function hiredFor(text: string): string {
  for (const line of text.replace(/\((?:e|s|es|ne|se|euse)\)/gi, "").split(/\n+/)) for (const pattern of hires) for (const m of line.matchAll(pattern)) {
    const role = one(m[1].split(until)[0]);
    if (role.length >= 5 && role.length <= 90 && !nobody.test(role) && (work.test(role) || roleOfTitle(role))) return role;
  }
  return "";
}
const titleLike = (line: string) => line.length >= 5 && line.length <= 100 && line.split(" ").length <= 14 && !/[.;,:]$/.test(line) && work.test(line) && !/recrut|hiring|\b(?:nous|vous|we|you)\b/i.test(line);
/** "Stage PFE Backend chez Acme, Rabat": the role and the company in one line. */
function roleAt(lines: readonly string[]) {
  const said = new RegExp(`^([^.!?;:]{5,90}?)\\s+(?:[Cc]hez|[Aa]t|@)\\s+(${name})(?=\\s*(?:[,(|–—]|- |$))`, "u");
  return lines.slice(0, 4).map((line) => said.exec(line)).find((m) => m && titleLike(m[1]) && !notName.test(m[2])) ?? null;
}
function titleIn(lines: readonly string[], text: string, company: string): string {
  const top = header(lines)?.title ?? labelled(lines, "job title|intitul[ée](?: du poste)?|poste|titre(?: du poste)?|position|role|objet")[0] ?? lines.slice(0, 4).find((line) => /^offre d['’ ]?(?:emploi|stage)\s*[|:–—-]/i.test(line));
  return cleanTitle(top ?? roleAt(lines)?.[1] ?? (hiredFor(text) || (lines.slice(0, 12).find(titleLike) ?? "")), company);
}

const name = "[\\p{Lu}\\p{N}][\\p{L}\\p{N}&.'’+-]*(?: (?:[\\p{Lu}\\p{N}&][\\p{L}\\p{N}&.'’+-]*|of|de|du|et|and)){0,4}";
const notName = /^(?:on|nous|notre|nos|le|la|les|l['’].*|we|our|who|the|this|that|us|you|it|stages?|offre.*|job|role)$/i;
function companyOf(lines: readonly string[], text: string): string {
  const first = (source: string, from: readonly string[] = lines) => { for (const line of from) { const found = new RegExp(source, "u").exec(line)?.[1]; if (found && !notName.test(found)) return found; } return undefined; };
  const beside = lines.slice(0, 4).map((line) => /^(.{2,60}?)\s+[–—-]\s+(.{2,60})$/.exec(line)).find((m) => m && cityIn(m[2]) && !work.test(m[1]) && !eventWord.test(m[1]))?.[1];
  const mail = emailIn(text)?.split("@")[1].split(".")[0] ?? "";
  const found = header(lines)?.company ?? labelled(lines, "entreprise|soci[ée]t[ée]|company(?: name)?|employeur|employer|organisation")[0]
    ?? first(`^[^\\p{L}\\p{N}]*(${name}) (?:[Rr]ecrute|RECRUTE|is hiring|IS HIRING)(?![\\p{L}])`) ?? first(`^(?:[ÀAà] propos d(?:e |['’])|About )(${name})\\s*:?$`) ?? beside ?? roleAt(lines)?.[2]
    ?? first(`(?:^|\\s)At (${name}), an? ${name} company`) ?? first(`(?:^|\\s)(?:At|Chez) (${name})\\s?,`) ?? first(`^(${name}) (?:is|est) (?:the|an?|one|une?|le|la|l['’])`)
    ?? (mail.length > 3 && !/^(?:gmail|hotmail|outlook|yahoo|live|icloud)$/.test(mail) ? text.match(/[\p{L}\p{N}&.-]+/gu)?.find((w) => key(w) === key(mail)) : undefined);
  return one(found ?? "").replace(/[.,:]+$/, "").slice(0, 100);
}
function placeOf(lines: readonly string[], text: string): string {
  return [...labelled(lines, "ville|lieu(?: du poste| de travail| de stage)?|location|localisation|city|adresse|work location"), header(lines)?.place ?? "", text].map(cityIn).find(Boolean) ?? "";
}

const span2 = /(\d{1,2})\s*(?:\+\s*)?(?:(?:à|a|-|–|to|ou|or|\/)\s*\d{1,2}\s*)?\+?\s*(?:ans|ann[ée]es?|years?|yrs)(?!\p{L})/giu;
/** The fewest years of experience the listing asks for. Null when it doesn't say. */
export function yearsAsked(text: string): number | null {
  const found = [...text.matchAll(span2)].filter((m) => /exp[ée]rien/i.test(text.slice(Math.max(0, m.index - 90), m.index + m[0].length + 90))).map((m) => Number(m[1])).filter((n) => n < 16);
  return found.length ? Math.min(...found) : null;
}
/** A title like "Senior" or "Confirmé" also asks for experience, even when the text gives no number. */
export function yearsByTitle(title: string): number | null {
  if (word("junior|d[ée]butant\\p{L}*|stages?|stagiaires?|interns?|internship|pfe").test(title)) return null;
  return word("lead|principal|head|director|directeur|directrice|architecte?").test(title) ? 7 : word("s[ée]nior|sr").test(title) ? 5 : word("confirm[ée]\\p{L}*|exp[ée]riment[ée]\\p{L}*|experienced").test(title) ? 3 : null;
}

const internTitle = word("stages?|stagiaires?|pfe|pfa|interns?|internships?|alternan\\p{L}*");
const stage = /dur[ée]e du stage|sujet de (?:stage|pfe)|(?:stage|projet) de fin d['’] ?[ée]tudes|stage pfe|offre de stage|stage de \d|\d[- ]?(?:mois|months?) (?:de stage|internship)|end[- ]of[- ]stud\w+ (?:internship|project)|\d+-month internship/gi;
const jobWord = word("cdi|cdd|permanente?|full[- ]time|temps plein|fixed[- ]term(?: contract)?|cr[ée]ation de poste");
/** An internship in the text itself, but not in "experience, internship included". */
export const asksForIntern = (text: string) => [...text.matchAll(stage)].some((m) => !/exp[ée]rien/i.test(text.slice(Math.max(0, m.index - 80), m.index)) && !/^.{0,25}(?:inclus|included|compris)/i.test(text.slice(m.index)));
function typeOf(lines: readonly string[], text: string, title: string, years: number | null): "internship" | "job" | "" {
  const said = [title, ...labelled(lines, "type de contrat|contrat|contract(?: type)?|job type|type"), ...lines.slice(0, 14).filter((line) => /^(?:internship|stage|permanent|full[- ]time|part[- ]time|fixed[- ]term contract|cdi|cdd|temps plein)$/i.test(line))];
  if (said.some((line) => internTitle.test(line))) return "internship";
  if (said.some((line) => jobWord.test(line))) return "job";
  if (asksForIntern(text)) return (years ?? 0) >= 2 ? "" : "internship"; // one post for both: the student says which
  return jobWord.test(text) || (years ?? 0) >= 1 ? "job" : "";
}

/** The lowest monthly amount in dirhams. A day rate or a yearly amount is not one. */
export function monthlyPay(text: string): string {
  const line = text.split(/\n+/).find((l) => /\d[\d .,]*\s*(?:dhs?|mad|dirhams?)(?!\p{L})/iu.test(l) && !/jour|day|heure|hour|\ban\b|annuel|year|annum/i.test(l));
  const amounts = [...(line ?? "").matchAll(/(\d{1,3}(?:[ .,]\d{3})+|\d{4,6})(?:[.,]\d{2})?(?!\d)/g)].map((m) => Number(m[1].replace(/\D/g, ""))).filter((n) => n >= 1000 && n <= 90_000);
  return amounts.length ? String(Math.min(...amounts)) : "";
}

const study = /bac\s*\+\s*\d|derni[èe]re ann[ée]e|final[- ]year|[ée]cole d['’]ing[ée]nieur|engineering (?:degree|school|student)|\b(?:bachelor|master)['’]?s?\b(?![- ](?:data|branch|key|class|of ceremonies))|\b(?:degree|ph\.?d|b\.?sc|m\.?sc)\b(?!s? (?:of|angle))|dipl[ôo]m|niveau licence|titulaire d.une licence/i;
/** The sentence about a degree, word for word, or nothing. */
export const studyCondition = (text: string) => text.split(/(?<=[.;!?])\s|\n+/).map(one).find((sentence) => sentence.length <= 300 && study.test(sentence)) ?? "";

const aboutCompany = /^(?:[àa] propos\b(?! du poste| de l['’]offre)|about (?!the (?:job|role|position))|l['’]entreprise$|entreprise$|description de l['’]entreprise|qui sommes|company (?:description|overview)|who we are|introduction$|pourquoi (?:nous )?rejoindre|why join|(?:ce que )?nous (?:vous )?offrons|ce que vous y gagnez|what we offer|we offer|benefits|avantages|informations suppl[ée]mentaires)/i;
const aboutRole = /^(?:(?:le |votre |les )?postes?\b|description du poste|about the (?:job|role|position)|job (?:description|overview|responsibilities|qualifications|title)|(?:vos |principales |nos )?missions?|(?:principales )?responsabilit|(?:main |your |primary )*responsibilit|your (?:role|primary)|(?:votre )?profil|qualifications?|comp[ée]tences|requirements|required|what you|ce que vous ferez|(?:additional )?skills|pr[ée]-?requis|formation)/i;
const optionalPart = /^(?:nice to have|bonus|atouts?|preferred|additional skills|les plus)/i;
const optional = /nice to have|bonus|(?:serait|est|constitue|sont) un (?:r[ée]el |vrai )?(?:plus|atout)|un plus\b|souhait[ée]|appr[ée]ci[ée]|preferred|(?:is|are|would be) (?:a plus|an advantage)|advantage/i;
/** The part about the job, split into what is needed and what is only a bonus. What a company says about itself names its partners, not the skills it asks for. */
export function askedFor(text: string): { needed: string; bonus: string } {
  const all = text.split(/(?<=[.;!?])\s|\n+/).map(one).filter(Boolean), start = all.findIndex((line) => /^(?:job title|job overview|intitul[ée]|pr[ée]sentation du poste)/i.test(line));
  const needed: string[] = [], bonus: string[] = [], again = all.findIndex((line, i) => i > all.length / 3 && /^(?:french|fran[çc]ais|english|anglais)(?: version)?$/i.test(line));
  let part: "role" | "company" | "bonus" = "role";
  for (const line of all.slice(start < all.length / 2 ? Math.max(start, 0) : 0, again < 0 ? undefined : again)) { // the same offer, said again in another language
    if (line.length <= 70 && !/[.;,]$/.test(line)) part = optionalPart.test(line) ? "bonus" : aboutRole.test(line) ? "role" : aboutCompany.test(line) ? "company" : part;
    if (part === "bonus" || (part === "role" && optional.test(line))) bonus.push(line); else if (part === "role") needed.push(line);
  }
  return { needed: needed.join("\n"), bonus: bonus.join("\n") };
}

// ---- How to apply ----

const shortLink = /(?:^|\.)(?:lnkd\.in|bit\.ly|shorturl\.at|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|rb\.gy|ow\.ly|buff\.ly)$/i;
const social = /(?:^|\.)(?:whatsapp\.com|wa\.me|instagram\.com|facebook\.com|fb\.com|t\.me|telegram\.me|x\.com|twitter\.com|youtube\.com|youtu\.be|tiktok\.com|discord\.(?:gg|com))$/i;
export const isShortLink = (url: string) => URL.canParse(url) && shortLink.test(new URL(url).hostname);
/** The page to apply on: the link beside "apply" first, never a short link or a social channel. */
export function linkIn(text: string): { link: string; short: boolean } {
  const all = text.split(/\n+/).flatMap((line) => (line.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? []).map((url) => ({ url: url.replace(/[.,;:!?]+$/, ""), apply: /appl|postul|candidat|d[ée]tail|regist|inscri|career|recrut/i.test(line) }))).filter((l) => URL.canParse(l.url));
  const pages = all.filter((l) => !isShortLink(l.url) && !social.test(new URL(l.url).hostname));
  return { link: (pages.find((l) => l.apply) ?? pages[0])?.url ?? "", short: all.some((l) => isShortLink(l.url)) };
}

export type Facts = { title: string; company: string; engagement: "internship" | "job" | ""; city: string; remote: boolean; role: string; skills: string[]; bonus: string[]; educationText: string; monthlyMad: string; minYears: string; link: string; email: string };
/** Everything the rules are sure about. */
export function factsIn(text: string): Facts {
  const lines = linesOf(text), company = companyOf(lines, text), title = titleIn(lines, text, company), city = placeOf(lines, text), { needed, bonus } = askedFor(text);
  const asked = yearsAsked(text), engagement = typeOf(lines, text, title, asked), skills = skillsIn(`${title}\n${needed}`), extra = skillsIn(bonus).filter((skill) => !skills.includes(skill));
  const said = roleOfTitle(title) ?? (title ? null : roleOfTitle(lines.slice(0, 3).join(" ")));
  const years = engagement === "internship" ? null : asked ?? yearsByTitle(title);
  return { title, company, engagement, city, remote: !city && word("remote|t[ée]l[ée]travail|[àa] distance").test(text) && word("maroc|morocco|moroccan|dhs?|mad").test(text), role: (said ?? roleBySkills(skills))?.id ?? "",
    skills: skills.length ? skills : skillsIn(text), bonus: extra, educationText: studyCondition(text), monthlyMad: monthlyPay(text), minYears: years ? String(years) : "", link: linkIn(text).link, email: emailIn(text) ?? "" };
}

export type Missing = { field: "applyUrl" | "companyName" | "title" | "engagement" | "city" | "requiredSkills"; needed: boolean; text: string };
/** What we still need, each with how to get it. `link` is what the student already pasted. */
export function missingIn(facts: Pick<Facts, "title" | "company" | "engagement" | "city" | "remote" | "skills" | "link" | "email">, text: string, link = ""): Missing[] {
  const how = /message priv[ée]|(?<!\p{L})(?:mp|dm|inbox)(?!\p{L})|direct message/iu.test(text) ? "They ask for a private message. Paste the link of their post, so you can find it again."
    : linkIn(text).short ? "The link in the text is a short one. Open it, then paste the address of the page it leads to."
    : word("par e-?mail|by e-?mail|envoye[rz] (?:votre|leur|nous leur|vos) (?:cv|candidature)").test(text) ? "It asks for an email but gives no address. Paste the link of the page where you found it." : "The text gives no link. Paste the address of the page where you found it.";
  return [
    ...(link || facts.link || facts.email ? [] : [{ field: "applyUrl", needed: true, text: how } as const]),
    ...(facts.company ? [] : [{ field: "companyName", needed: true, text: "The text doesn't name the company." } as const]),
    ...(facts.title ? [] : [{ field: "title", needed: true, text: "The text gives no clear job title. Choose the closest role, then write the title." } as const]),
    ...(facts.engagement ? [] : [{ field: "engagement", needed: true, text: "It doesn't say clearly if this is an internship or a job." } as const]),
    ...(facts.skills.length ? [] : [{ field: "requiredSkills", needed: false, text: "It names no technical skill we know. Without one, we can't score it." } as const]),
    ...(facts.city || facts.remote ? [] : [{ field: "city", needed: false, text: "It gives no city." } as const]),
  ];
}
/** Before a text leaves for the AI: addresses and phone numbers stay here. */
export const withoutContacts = (text: string) => text.replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]").replace(/(?:\+|\b00)\d[\d .-]{7,18}\d|\b0[5-8](?:[ .-]?\d{2}){4}\b/g, "[phone]");
