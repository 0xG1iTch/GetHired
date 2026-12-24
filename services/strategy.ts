// PROD-14, ARCH-38–42. Keep application priority separate from the published fit formula.
import type { Evidence, Match, Preferences, Experience } from "@/lib/contracts";
import { cityKey } from "@/lib/cities";
import { skillLabel, skillsShownBy } from "@/lib/skills";

type Work = Pick<Experience, "field" | "startedWork" | "kind"> & { companyFictional: boolean };

export function assess(match: Match, rows: Evidence[], work: Work[], prefs: Preferences, check: string | null): NonNullable<Match["assessment"]> {
  const { job } = match;
  const relevant = new Set([...job.requiredSkills, ...job.tasks, ...job.preferredSkills]);
  const shown = new Set<string>();
  const projects = new Map<string, Set<string>>();
  for (const row of rows) {
    if (row.status !== "confirmed") continue;
    const skills = skillsShownBy(row.skill).filter(s => relevant.has(s));
    if (!skills.length) continue;
    for (const skill of skills) shown.add(skill);
    // One contribution and its implied skills still count as one responsibility.
    const contributions = projects.get(row.projectId) ?? new Set<string>();
    contributions.add(row.skill);
    projects.set(row.projectId, contributions);
  }
  return {
    check, tasks: job.tasks.filter(s => shown.has(s)), preferred: job.preferredSkills.filter(s => shown.has(s)),
    projectCount: projects.size, combined: [...projects.values()].some(set => set.size >= 2),
    fieldExperience: work.some(w => w.kind === "work" && w.startedWork && !w.companyFictional && w.field === job.field),
    timingConflict: !!(job.startsOn && prefs.startFrom && job.startsOn < prefs.startFrom),
    locationConflict: !!(job.city && prefs.cities.length && !prefs.cities.some(c => cityKey(c) === cityKey(job.city!))
      && !(prefs.remoteOk && ["wider","morocco-only"].includes(job.remote))),
  };
}

export function relevantMatch(m: Match) {
  // The catalogue stays complete. Recommendations require technical proof, even on the right path.
  return !m.insufficientDetail && m.fit >= 30 && m.met.length > 0 &&
    (m.met.length * 3 >= m.job.requiredSkills.length || m.met.length >= 2) &&
    (m.parts.path !== 0 || m.met.length * 2 >= m.job.requiredSkills.length);
}

export function checks(m: Match) {
  const a = m.assessment;
  return [
    ...(m.eligibility === "needs-confirmation" ? [a?.check ?? "Check eligibility"] : []),
    ...(a?.timingConflict ? ["Starts before your availability"] : []),
    ...(a?.locationConflict ? ["Outside your preferred locations"] : []),
  ];
}

export function strategyNote(m: Match) {
  const a = m.assessment;
  const proof = [
    a?.combined && "Multiple relevant contributions in one project",
    a && a.projectCount > 1 && "Evidence across " + a.projectCount + " projects",
    a?.tasks.length && "Tasks demonstrated: " + a.tasks.map(skillLabel).join(", "),
    a?.preferred.length && "Preferred skills: " + a.preferred.map(skillLabel).join(", "),
    m.placement.visible && "1337 work history in this field",
  ].filter(Boolean);
  return proof.join(" · ");
}

function support(m: Match) {
  const a = m.assessment;
  return a ? Number(a.fieldExperience) + Number(a.combined) + Number(a.projectCount > 1)
    + Number(a.preferred.length > 0) + Number(a.tasks.length > 0) : 0;
}

// Within the same readiness, fit band and visible-history group, prefer richer evidence and fewer gaps.
// Stable sort keeps exact fit and freshness as the final tie breakers.
export function prioritize(matches: Match[], handled: Set<string>, fitOnly = false) {
  const candidates = matches.filter(m => !handled.has(m.job.id) && relevantMatch(m));
  if (fitOnly) return candidates;
  return candidates.toSorted((a,b) =>
    Number(a.eligibility !== "eligible") - Number(b.eligibility !== "eligible") ||
    checks(a).length - checks(b).length || b.band - a.band ||
    Number(b.placement.visible) - Number(a.placement.visible) ||
    support(b) - support(a) || a.missing.length - b.missing.length);
}
