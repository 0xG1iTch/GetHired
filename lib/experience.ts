// Y2: words and company lookup shared by the experience form (browser) and services/experiences.ts (server).
import type { Company, Experience, Field } from "@/lib/contracts";

export const fieldLabels: Record<Field, string> = {
  backend: "Backend engineering",
  frontend: "Frontend engineering",
  fullstack: "Full-stack engineering",
  systems: "Systems programming",
  devops: "DevOps and infrastructure",
  "data-ai": "Data and AI",
};
export const stages = ["Applied", "Test or assignment", "Interview", "Offer"] as const;
export const applicationOutcomes = ["pending", "no-reply", "rejected", "withdrew", "offer-not-started"] as const;
export const outcomeLabels: Record<Experience["outcome"], string> = {
  started: "Started work",
  pending: "Still waiting",
  "no-reply": "No reply",
  rejected: "Rejected",
  withdrew: "I withdrew",
  "offer-not-started": "Got an offer, didn't start",
};

const normalize = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

/** Exact name or alias only. The student confirms the result, so a near miss is never guessed (UX-17). */
export function findCompany(name: string, companies: Company[]): Company | undefined {
  const typed = normalize(name);
  return companies.find((c) => [c.name, ...c.aliases].some((known) => normalize(known) === typed));
}

const filler = new Set(["maroc", "morocco", "group", "groupe", "sa", "sarl", "sas", "ltd", "inc", "the", "le", "la", "les", "de", "du", "et", "and", "company", "societe"]);
const wordsOf = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !filler.has(w));
/** Known companies with a close name, to offer as "Do you mean…". The student picks one, so nothing is joined by a guess. */
export function similarCompanies(name: string, companies: Company[], limit = 3): Company[] {
  const typed = wordsOf(name), joined = typed.join("");
  if (joined.length < 3 || findCompany(name, companies)) return [];
  const score = (c: Company) => Math.max(...[c.name, ...c.aliases].map((known) => {
    const own = wordsOf(known), text = own.join("");
    if (text && (text.startsWith(joined) || (text.length > 3 && joined.startsWith(text)))) return 2;
    return own.length > 0 && own.every((w) => w.length > 2 && typed.includes(w)) ? 1 : 0;
  }));
  return companies.map((c) => [c, score(c)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([c]) => c);
}
/** The first company a pasted offer names. Short names are skipped, they appear inside ordinary words. */
export function companyIn(text: string, companies: Company[]): Company | undefined {
  const plain = ` ${normalize(text).replace(/[^\p{L}\p{N}&+.'-]+/gu, " ").replace(/[.'](?=\s)/g, "")} `;
  return companies.flatMap((c) => { const at = c.name.length > 3 ? plain.indexOf(` ${normalize(c.name)} `) : -1; return at < 0 ? [] : [[c, at] as const]; })
    .sort((a, b) => a[1] - b[1] || b[0].name.length - a[0].name.length)[0]?.[0];
}

/** Work experience in years, for listings that ask for some: an internship counts half a year, a job at least one. */
export const yearsOfWork = (rows: readonly Pick<Experience, "engagement" | "startedWork" | "currentlyWorking" | "year">[], thisYear = new Date().getFullYear()): number =>
  rows.filter((e) => e.startedWork).reduce((sum, e) => sum + (e.engagement === "internship" ? 0.5 : e.currentlyWorking ? Math.max(1, thisYear - e.year) : 1), 0);

const monthYear = (day: string, year = true) => new Date(day).toLocaleDateString("en-US", { month: "short", ...(year && { year: "numeric" }), timeZone: "UTC" });
/** "Jun to Sep 2025", "Feb 2026 to now", or the year when we don't know the months. */
export function periodText({ startedOn: from, endedOn: to, currentlyWorking, year }: { startedOn: string | null; endedOn: string | null; currentlyWorking: boolean; year: number }): string {
  if (!from) return String(year);
  if (!to) return currentlyWorking ? `${monthYear(from)} to now` : monthYear(from);
  return from === to ? monthYear(from) : `${monthYear(from, from.slice(0, 4) !== to.slice(0, 4))} to ${monthYear(to)}`;
}

/** The rows of public.work_history: the number of students, then the years and types at least 3 of them share (UX-98). */
export function historyOf(data: unknown) {
  const rows = (data ?? []) as { part: string; what: string; people: number | null }[], of = (part: string) => rows.filter((row) => row.part === part);
  return { people: of("all")[0]?.people ?? null, years: of("year").map((row) => row.what), types: of("type").map((row) => row.what) };
}
