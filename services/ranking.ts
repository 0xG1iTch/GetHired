// Owner: Aymane. A2: the matching engine as pure functions (docs/system-design.md "Matching", ARCH-38 to ARCH-42).
// No database, no model, no clock: the same input always gives the same order (ARCH-40). A7 feeds it real data in matching.ts.
// Source policy, entitlement and geography come first and live in one place, the policy service (A5, SRC-01 to SRC-12):
// pass only jobs it allowed. This file applies the rest of ARCH-38: active state, then the student's hard constraints.
import { AppError, type CareerPath, type Evidence, type Job, type Match, type PlacementSummary, type Preferences, type Project } from "@/lib/contracts";
import { cityKey } from "@/lib/cities";
import { experienceLimit, MAX_FIT, WEIGHTS } from "@/lib/fit";
import { roleById, roleOfOffer } from "@/lib/roles";
import { skillsShownBy } from "@/lib/skills";

// The weights are prototype guesses, kept in one place (lib/fit.ts) so they can be tuned (§7.2).
export const BAND_WIDTH = 5; // Match.band is floor(fit / 5) in lib/contracts.ts

export type Parts = Match["parts"];
/** `years`: work experience so far. Left out, a listing that asks for some is not held back. */
export type Student = { path: CareerPath | null; evidence: Evidence[]; preferences: Preferences; years?: number };

/**
 * Active state and hard constraints. `null` = excluded: never returned.
 * A study condition is quoted on the offer's page and changes nothing here: not the list, the score or the order (PROD-14).
 */
export function eligibility(job: Job, engagement: Job["engagement"], today: string): Match["eligibility"] | null {
  if (job.expiresOn !== null && job.expiresOn < today) return null; // ISO dates compare as text; open on its last day
  if (job.engagement !== engagement) return null;
  return "eligible";
}

/** Skill -> IDs of the evidence that shows it. Only evidence the student confirmed counts (ARCH-34). */
function confirmedBySkill(evidence: Evidence[]): Map<string, string[]> {
  const bySkill = new Map<string, string[]>();
  for (const e of evidence) if (e.status === "confirmed") for (const skill of skillsShownBy(e.skill)) bySkill.set(skill, [...(bySkill.get(skill) ?? []), e.id]);
  return bySkill;
}

const ratio = (hits: number, total: number) => (total === 0 ? null : hits / total);

/**
 * Soft preferences part: met preferences / preferences the student set, or null when none is set.
 * Engagement is not here: it is a hard filter in eligibility().
 * A preference is set when it has a value: `cities` non-empty, `startFrom` or `minMonthlyMad` not null.
 * `remoteOk` is not a preference of its own; it can only widen what meets `cities`.
 */
export function scorePreferences(job: Job, prefs: Preferences): number | null {
  // The denominator is what the student set, so a value the listing leaves out counts as not met: vagueness earns nothing.
  const met: boolean[] = [];
  if (prefs.cities.length > 0) {
    const remote = prefs.remoteOk && (job.remote === "morocco-only" || job.remote === "wider");
    const city = job.city && cityKey(job.city);
    met.push(remote || prefs.cities.some((c) => cityKey(c) === city));
  }
  if (prefs.startFrom !== null) met.push(job.startsOn !== null && job.startsOn >= prefs.startFrom);
  if (prefs.minMonthlyMad !== null) met.push(job.monthlyMad !== null && job.monthlyMad >= prefs.minMonthlyMad);
  return met.length === 0 ? null : met.filter(Boolean).length / met.length;
}

/** 1 for the student's own role, half for a close one. The backend field also holds SAP work, so an offer's field alone isn't enough. */
function pathPart(job: Job, path: CareerPath): number {
  if (job.field !== path.field) return path.relatedFields.includes(job.field) ? 0.5 : 0;
  const role = roleOfOffer(job);
  return !role || role.field !== path.field || role.id === path.id ? 1 : 0.5;
}

/** Each part from 0 to 1, or null when the category is empty (left out and rescaled). */
export function scoreParts(job: Job, student: Student): Parts {
  const shown = confirmedBySkill(student.evidence);
  const { path } = student;
  return {
    path: path && pathPart(job, path),
    skills: ratio(job.requiredSkills.filter((s) => shown.has(s)).length, job.requiredSkills.length),
    // A task is covered when a confirmed project shows the same slug (TASKS.md: jobs list task slugs, no free text).
    evidence: ratio(job.tasks.filter((t) => shown.has(t)).length, job.tasks.length),
    preferences: scorePreferences(job, student.preferences),
  };
}

/** Weighted sum over the parts that aren't empty, rescaled to 100 and rounded to one decimal. */
export function fitScore(parts: Parts, weights: Record<keyof Parts, number> = WEIGHTS): number {
  let points = 0;
  let total = 0;
  for (const key of Object.keys(weights) as (keyof Parts)[]) {
    const part = parts[key];
    if (part === null) continue;
    points += weights[key] * part;
    total += weights[key];
  }
  return total === 0 ? 0 : Math.round((points / total) * 1000) / 10;
}

/** The most this student can reach here: the general maximum, or less when the listing asks for more experience than they have. */
export const highest = (job: Pick<Job, "minYears">, { years }: Pick<Student, "years">): number => job.minYears && years !== undefined ? experienceLimit(job.minYears, years) : MAX_FIT;

/** One job for one student. `placement` is the company's summary for the job's own field, from the community service. */
export function matchJob(job: Job, student: Student, placement: PlacementSummary, today: string): Match | null {
  const status = eligibility(job, student.preferences.engagement, today);
  if (status === null) return null;
  // History from another company or field would move the job for the wrong reason (ARCH-41: same-field history only).
  if (placement.companyId !== job.companyId || placement.field !== job.field) {
    throw new AppError("invalid", "Placement summary is for another company or field");
  }
  const shown = confirmedBySkill(student.evidence);
  const parts = scoreParts(job, student);
  // Tasks alone gave 100 to a listing that asks for no skill. Without required skills there is no honest number (UX-23).
  const insufficientDetail = job.requiredSkills.length === 0;
  const limit = highest(job, student), fit = insufficientDetail ? 0 : Math.min(limit, fitScore(parts));
  return {
    job,
    eligibility: status,
    fit,
    band: Math.floor(fit / BAND_WIDTH),
    parts,
    met: job.requiredSkills.filter((s) => shown.has(s)).map((skill) => ({ skill, evidenceIds: shown.get(skill)! })),
    missing: job.requiredSkills.filter((s) => !shown.has(s)), // stays visible even on a high score (§7.2)
    insufficientDetail,
    placement,
    ...(job.minYears && student.years !== undefined && { experience: { asked: job.minYears, have: student.years, limit } }),
  };
}

/**
 * Default order (ARCH-41): band, then visible same-field history (yes or no, never the count), then exact fit, then newest.
 * Fit only drops the history step. "Insufficient detail" goes after the ranked list.
 */
export function rankMatches(matches: Match[], opts: { fitOnly?: boolean } = {}): Match[] {
  const outside = (m: Match) => Number(m.insufficientDetail);
  const history = (m: Match) => (!opts.fitOnly && m.placement.visible ? 1 : 0);
  return matches.toSorted(
    (a, b) =>
      outside(a) - outside(b) ||
      b.band - a.band ||
      history(b) - history(a) ||
      b.fit - a.fit ||
      b.job.postedOn.localeCompare(a.job.postedOn) ||
      a.job.id.localeCompare(b.job.id), // last resort, so equal jobs never swap between calls
  );
}

/** Real offers only, whenever there are some. Demo listings never join a live list (SRC-34). */
export function liveFirst(matches: Match[]): Match[] {
  const live = matches.filter((m) => !m.job.isFictional);
  return live.length ? live : matches;
}

export type NextSkill = { skill: string; jobIds: string[]; onPath?: boolean };

/**
 * The skills or tasks that would lift this student's five best openings most, each with the listings that ask for it.
 * It scores the same jobs again with one more confirmed skill, so the advice can never disagree with the ranking.
 * Skills of the chosen role come first: one offer that asks only for Excel must not decide what a backend student learns.
 */
/** `market` is where the demand is counted. Pass every offer when `matches` holds only the tracked ones, or equal skills would follow the alphabet. */
export function nextSkills(matches: Match[], student: Student, limit = 3, market = matches): NextSkill[] {
  const clear = (m: Match) => !m.insufficientDetail && m.parts.path !== 0, usable = matches.filter(clear), asking = market.filter(clear);
  const best = usable.toSorted((a, b) => b.fit - a.fit || a.job.id.localeCompare(b.job.id)).slice(0, 5);
  const shown = confirmedBySkill(student.evidence);
  const asks = (job: Job) => [...job.requiredSkills, ...job.tasks];
  const { path } = student, own = new Set([...(path?.coreSkills ?? []), ...(path?.tasks ?? []), ...(roleById(path?.id)?.further ?? [])]);
  const candidates = [...new Set(best.flatMap((m) => asks(m.job)))].filter((skill) => !shown.has(skill));
  return candidates
    .map((skill) => {
      const extra: Evidence = { id: "next", projectId: "next", skill, claim: "", sourceRef: "", status: "confirmed" };
      const richer = { ...student, evidence: [...student.evidence, extra] };
      return {
        skill,
        jobIds: asking.filter((m) => asks(m.job).includes(skill)).map((m) => m.job.id),
        gain: best.reduce((sum, m) => sum + Math.min(highest(m.job, student), fitScore(scoreParts(m.job, richer))) - m.fit, 0),
      };
    })
    .toSorted((a, b) => Number(own.has(b.skill)) - Number(own.has(a.skill)) || b.gain - a.gain || b.jobIds.length - a.jobIds.length || a.skill.localeCompare(b.skill))
    .slice(0, limit)
    .map(({ skill, jobIds }) => ({ skill, jobIds, onPath: own.has(skill) }));
}

/** What each thing the listing names and the student doesn't show yet would do to this one score, best first. */
export function improvements(match: Match, student: Student): { skill: string; fit: number }[] {
  if (match.insufficientDetail) return [];
  const shown = confirmedBySkill(student.evidence);
  return [...new Set([...match.job.requiredSkills, ...match.job.tasks])].filter((skill) => !shown.has(skill)).map((skill) => {
    const extra: Evidence = { id: "next", projectId: "next", skill, claim: "", sourceRef: "", status: "confirmed" };
    return { skill, fit: Math.min(match.experience?.limit ?? MAX_FIT, fitScore(scoreParts(match.job, { ...student, evidence: [...student.evidence, extra] }))) };
  }).filter((step) => step.fit > match.fit).toSorted((a, b) => b.fit - a.fit);
}

/** One thing the listing names. `projects` is null when the student has not confirmed it. */
export type Proof = { skill: string; projects: string[] | null };

/** Everything the listing names, each with the student's own projects that show it. */
export function roleProof(job: Pick<Job, "requiredSkills" | "tasks">, evidence: Evidence[], projects: Pick<Project, "id" | "name">[]): { skills: Proof[]; tasks: Proof[] } {
  const names = new Map(projects.map((p) => [p.id, p.name])), rows = new Map(evidence.map((e) => [e.id, e]));
  const shown = confirmedBySkill(evidence);
  const proof = (skill: string): Proof => ({ skill, projects: shown.get(skill) ? [...new Set(shown.get(skill)!.flatMap((id) => names.get(rows.get(id)!.projectId) ?? []))] : null });
  return { skills: job.requiredSkills.map(proof), tasks: job.tasks.filter((task) => !job.requiredSkills.includes(task)).map(proof) };
}
