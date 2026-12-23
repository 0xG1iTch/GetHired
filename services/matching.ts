// A7 integration for Mohamed's M2/M4: keep Aymane's pure ranking algorithm unchanged.
import { AppError, type Company, type Field, type Job, type Match, type MatchingService, type PlacementSummary, type Viewer } from "@/lib/contracts";
import { suggestPaths, careerPaths } from "./paths";
import { evidence } from "./evidence";
import { community } from "./community";
import { listJobs } from "./jobs";
import { getPreferences } from "./preferences";
import { matchJob, rankMatches } from "./ranking";
import { listMyExperiences, type MyExperience } from "./experiences";
import { education } from "@/lib/education";
import { OWN_SOURCE, SHARED_SOURCE } from "@/lib/offers";
import { mySubmissions } from "./offers";
import { demoPeople } from "@/fixtures/demo";

/** A demo company counts its fictional people plus the viewer's own consented record, never another student's (TASKS.md, "Demo data"). */
function demoPlacement({ companyId, field }: Pick<Job, "companyId" | "field">, mine: MyExperience[]): PlacementSummary {
  const me = mine.some(e => e.companyId === companyId && e.field === field && e.aggregateConsent && e.startedWork
    && (e.currentlyWorking || e.year >= new Date().getFullYear() - 2));
  const count = (demoPeople[`${companyId}/${field}`] ?? 0) + (me ? 1 : 0);
  return count >= 3 ? { visible: true, companyId, field, count } : { visible: false, companyId, field };
}

/** The company page's counts, by the same rules as the ranking. No overall total, so nothing can be found by subtraction (ARCH-52). */
export async function companyPlacements(viewer: Viewer, { id: companyId, isFictional }: Company, fields: Field[]): Promise<PlacementSummary[]> {
  if (isFictional) {
    const mine = await listMyExperiences(viewer).catch(() => []);
    return fields.map(field => demoPlacement({ companyId, field }, mine));
  }
  return (await Promise.all(fields.map(field => community.getPlacementSummaries([companyId], field).catch(() => [])))).flat();
}

export const matching: MatchingService = {
  suggestPaths,
  findOpenings: async (viewer, opts) => {
    const [jobs, rows, choice] = await Promise.all([listJobs(viewer, opts?.scope), evidence.listEvidence(viewer), getPreferences(viewer)]);
    const student = { path: careerPaths.find(p => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences };
    const today = new Date().toISOString().slice(0, 10);
    const summaries = await Promise.all([...new Set(jobs.map(j => j.field))].map(async field => {
      const ids = [...new Set(jobs.filter(j => j.field === field && !j.isFictional).map(j => j.companyId))];
      // Suppress rather than substitute a fixture when community data is unavailable.
      return community.getPlacementSummaries(ids, field).catch(() => []);
    }));
    const mine = jobs.some(j => j.isFictional) ? await listMyExperiences(viewer).catch(() => []) : [];
    const added = jobs.some(j => j.sourceId === SHARED_SOURCE) ? await mySubmissions(viewer).catch(() => new Map()) : new Map();
    const matches: Match[] = [];
    for (const job of jobs) {
      // Real listings only ever get real counts.
      const placement = job.isFictional ? demoPlacement(job, mine)
        : summaries.flat().find(s => s.companyId === job.companyId && s.field === job.field);
      // An offer the student added is always shown to them, whatever type of work they search for.
      const own = job.sourceId === OWN_SOURCE || added.has(job.id);
      const match = matchJob(job, own ? { ...student, preferences: { ...student.preferences, engagement: job.engagement } } : student, placement ?? { visible: false, companyId: job.companyId, field: job.field }, today);
      if (!match) continue;
      const condition = education(job.educationText, choice.qualification);
      if (condition.result !== "excluded") matches.push({ ...match, eligibility: condition.result });
      else if (own) matches.push({ ...match, eligibility: "needs-confirmation" });
    }
    return rankMatches(matches, { fitOnly: opts?.sortByFitOnly });
  },
  explainMatch: async (viewer, jobId) => {
    const found = (await matching.findOpenings(viewer)).find(m => m.job.id === jobId);
    if (!found) throw new AppError("not-found", "Job not available");
    return found;
  },
};
