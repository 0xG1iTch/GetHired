// Owner: Aymane. The places in a CV, read with fixed rules, to fill the experience and story forms (UX-75).
// Uploading a CV saves the complete ones at a company we know in My experiences, private. The student confirms the rest.
import type { Company, Experience, Field } from "./contracts";
import { entryText, readCv, sectionsOf } from "./cv";
import { companyIn } from "./experience";
import { roleOfTitle } from "./roles";
import { storyLength } from "./story";

export type CvJob = { company: string; companyId: string | null; role: string; field: Field | null; engagement: Experience["engagement"]; year: number | null; from: string | null; to: string | null; current: boolean; text: string };
const month = "janv?(?:ier|uary)?|f[ée]v(?:r(?:ier)?)?|feb(?:ruary)?|mar(?:s|ch)?|avr(?:il)?|apr(?:il)?|mai|may|juin|june?|juil(?:let)?|july?|ao[uû]t|aug(?:ust)?|sept?(?:embre|ember)?|oct(?:obre|ober)?|nov(?:embre|ember)?|d[ée]c(?:embre|ember)?";
const monthOfDate = new RegExp(`(?<!\\p{L})(?:${month})(?!\\p{L})\\.?(?=\\s*(?:\\d|[-–—/]))`, "giu");
const monthNames = ["jan", "f[ée]v|feb", "mar", "avr|apr", "mai|may", "juin|jun", "juil|jul", "ao|aug", "sep", "oct", "nov", "d[ée]c"].map((name) => new RegExp(`^(?:${name})`, "i"));
const moment = new RegExp(`(?<!\\p{L})(${month})(?!\\p{L})\\.?(?:\\s*(20\\d\\d))?|\\b(0?[1-9]|1[0-2])/((?:20)?\\d\\d)\\b`, "giu");
/** "Jun - Sep 2025" and "02/2026 - present": the first day of each month, or null when the CV gives only years. */
function datesIn(head: string): { from: string | null; to: string | null } {
  const found = [...head.matchAll(moment)].slice(0, 2).map(([, name, year, number, short]) => ({ month: name ? monthNames.findIndex((one) => one.test(name)) + 1 : Number(number), year: year ? Number(year) : short ? 2000 + Number(short) % 100 : null }));
  const [from, to] = found.map(({ month, year }) => { const y = year ?? found[1]?.year; return y ? `${y}-${String(month).padStart(2, "0")}-01` : null; });
  return from && !(to && to < from) ? { from, to: to ?? null } : { from: null, to: null };
}
/** The same work in the CV and in My experiences. */
export const sameJob = (job: CvJob, one: { startedWork: boolean; companyName: string; year: number }) => one.startedWork && one.companyName.toLowerCase() === job.company.toLowerCase() && (!job.year || Math.abs(one.year - job.year) < 2);
export const lacksOnlyField = (job: CvJob, today: string) => !job.field && isComplete({ ...job, field: "backend" }, today);
/** Enough to save it without a question, and already started: a planned internship doesn't count as work (PROD-03). */
export const isComplete = (job: CvJob, today: string) => job.company.length > 1 && job.role.length > 1 && !!job.field && !!job.year && (!job.from || job.from <= today);
/** What to save now: every complete job at a company we know, or the one the student tapped. Never one they already have. */
export const jobsToSave = (jobs: CvJob[], worked: Parameters<typeof sameJob>[1][], today: string, only: number | null = null) =>
  jobs.filter((job, at) => isComplete(job, today) && !worked.some((one) => sameJob(job, one)) && (only === null ? !!job.companyId : at === only));
const still = /\b(?:present|now|today|current|ongoing|en cours|actuel(?:lement)?)\b|présent|aujourd['’]hui/giu;
const working = /intern|stag|pfe|trainee|alternan|apprenti|engineer|ing[ée]nieur|develop|d[ée]velopp|freelanc|consult|analyst|admin|technici|architect|devops|scientist|officer|responsable|charg[ée]e? d|assistant|support|manager/i;

const noCompany = /^(?:freelance|independ[ae]nt|ind[ée]pendante?|self[- ]employed|remote|hybrid|on[- ]?site|t[ée]l[ée]travail|full[- ]time|part[- ]time|cdi|cdd|alternance|stage|internship)$/i;
/** What names a field in their own lines. Anything vaguer is a guess, so we ask. */
const namesField = /full[- ]?stack|front[- ]?end|back[- ]?end|devops|machine learning|data (?:engineer|scien|analy)\w*/i;

/** Every job, internship, PFE or freelance work the CV lists since 2018, in its own order. */
export function jobsIn(text: string, companies: Company[], thisYear: number): CvJob[] {
  const real = companies.filter((company) => !company.isFictional);
  return sectionsOf(readCv(text), "experience").flatMap(({ entries }) => entries).flatMap((entry) => {
    const head = entry.head.join(" | "), known = companyIn(head, real);
    const years = (head.match(/\b20\d\d\b/g) ?? []).map(Number).filter((year) => year <= thisYear);
    const parts = head.replace(monthOfDate, " ").replace(/\b\d{1,2}\/\d{2,4}\b|\b\d{4}\b/g, " ").replace(still, " ")
      .split(/[|,·•–—:()@]|\s-\s|\s(?:at|chez)\s/i).map((part) => part.replace(/^[\s-]+|[\s-]+$/g, "").replace(/\s+/g, " ")).filter((part) => part.length > 1);
    const role = parts.find((part) => working.test(part)) ?? "", year = years.length ? Math.min(...years) : null;
    const dates = datesIn(head);
    if (!parts.length || (!role && !known && !dates.from) || (year && year < 2018)) return []; // the end of a sentence or a page number, not a job
    return [{ company: known?.name ?? parts.find((part) => part !== role && !noCompany.test(part)) ?? "", companyId: known?.id ?? null, role: role.slice(0, 100), field: (roleOfTitle(role) ?? roleOfTitle(namesField.exec(entry.lines.join(" "))?.[0] ?? ""))?.field ?? null,
      engagement: /intern(?!al)|stag|pfe|trainee|alternan|apprenti/i.test(entryText(entry)) ? "internship" as const : "job" as const, year, ...dates, current: head.search(still) >= 0, text: entry.lines.join("\n").slice(0, storyLength) }];
  });
}
