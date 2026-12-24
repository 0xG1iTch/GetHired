// Owner: Aymane. The places in a CV, read with fixed rules, to fill the experience and story forms (UX-75).
// The student checks every answer before anything is saved.
import type { Company, Experience, Field } from "./contracts";
import { entryText, readCv, sectionsOf } from "./cv";
import { companyIn } from "./experience";
import { roleOfTitle } from "./roles";
import { storyLength } from "./story";

export type CvJob = { company: string; companyId: string | null; role: string; field: Field | null; engagement: Experience["engagement"]; year: number | null; current: boolean; text: string };
const month = "janv?(?:ier|uary)?|f[ée]v(?:r(?:ier)?)?|feb(?:ruary)?|mar(?:s|ch)?|avr(?:il)?|apr(?:il)?|mai|may|juin|june?|juil(?:let)?|july?|ao[uû]t|aug(?:ust)?|sept?(?:embre|ember)?|oct(?:obre|ober)?|nov(?:embre|ember)?|d[ée]c(?:embre|ember)?";
const monthOfDate = new RegExp(`(?<!\\p{L})(?:${month})(?!\\p{L})\\.?(?=\\s*(?:\\d|[-–—/]))`, "giu");
const still = /\b(?:present|now|today|current|ongoing|en cours|actuel(?:lement)?)\b|présent|aujourd['’]hui/giu;
const working = /intern|stag|pfe|trainee|alternan|apprenti|engineer|ing[ée]nieur|develop|d[ée]velopp|freelanc|consult|analyst|admin|technici|architect|devops|scientist/i;

/** Every job, internship, PFE or freelance work the CV lists since 2018, in its own order. */
export function jobsIn(text: string, companies: Company[], thisYear: number): CvJob[] {
  const real = companies.filter((company) => !company.isFictional);
  return sectionsOf(readCv(text), "experience").flatMap(({ entries }) => entries).flatMap((entry) => {
    const head = entry.head.join(" | "), known = companyIn(head, real);
    const years = (head.match(/\b20\d\d\b/g) ?? []).map(Number).filter((year) => year <= thisYear);
    const parts = head.replace(monthOfDate, " ").replace(/\b\d{1,2}\/\d{2,4}\b|\b\d{4}\b/g, " ").replace(still, " ")
      .split(/[|,·•–—:()@]|\s-\s|\s(?:at|chez)\s/i).map((part) => part.replace(/^[\s-]+|[\s-]+$/g, "").replace(/\s+/g, " ")).filter((part) => part.length > 1);
    const role = parts.find((part) => working.test(part)) ?? "", year = years.length ? Math.min(...years) : null;
    if (!parts.length || (year && year < 2018)) return [];
    return [{ company: known?.name ?? parts.find((part) => part !== role) ?? "", companyId: known?.id ?? null, role: role.slice(0, 100), field: roleOfTitle(role)?.field ?? null,
      engagement: /intern(?!al)|stag|pfe|trainee|alternan|apprenti/i.test(entryText(entry)) ? "internship" as const : "job" as const, year, current: head.search(still) >= 0, text: entry.lines.join("\n").slice(0, storyLength) }];
  });
}
