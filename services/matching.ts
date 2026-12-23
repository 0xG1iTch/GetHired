// A7 integration for Mohamed's M2/M4: keep Aymane's pure ranking algorithm unchanged.
import { AppError, type Match, type MatchingService } from "@/lib/contracts";
import { suggestPaths, careerPaths } from "./paths";
import { evidence } from "./evidence";
import { community } from "./community";
import { realPlacements } from "./placements";
import { listJobs } from "./jobs";
import { getPreferences } from "./preferences";
import { matchJob, rankMatches } from "./ranking";
export const matching: MatchingService = {
  suggestPaths,
  findOpenings: async (viewer, opts) => {
    const [jobs, rows, choice] = await Promise.all([listJobs(viewer, opts?.scope), evidence.listEvidence(viewer), getPreferences(viewer)]);
    const student = { path: careerPaths.find(p => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences };
    const today = new Date().toISOString().slice(0, 10);
    const summaries = await Promise.all([...new Set(jobs.map(j => j.field))].map(async field => {
      const ids = (demo: boolean) => [...new Set(jobs.filter(j => j.field === field && j.isFictional === demo).map(j => j.companyId))];
      const demo = await community.getPlacementSummaries(ids(true), field);
      // Suppress rather than substitute a fixture when community data is unavailable.
      const live = await realPlacements(viewer, ids(false), field).catch(() => []);
      return { demo, live };
    }));
    const matches: Match[] = [];
    for (const job of jobs) {
      const placement = summaries.flatMap(group => job.isFictional ? group.demo : group.live)
        .find(s => s.companyId === job.companyId && s.field === job.field);
      const match = matchJob(job, student, placement ?? { visible: false, companyId: job.companyId, field: job.field }, today);
      if (match) matches.push(match);
    }
    return rankMatches(matches, { fitOnly: opts?.sortByFitOnly });
  },
  explainMatch: async (viewer, jobId) => {
    const found = (await matching.findOpenings(viewer)).find(m => m.job.id === jobId);
    if (!found) throw new AppError("not-found", "Job not available");
    return found;
  },
};
