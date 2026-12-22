// Owner: Aymane (A6: Mohamed). STUB on fictional data until A2 and A7; suggestPaths is live in services/paths.ts.
import { matches } from "@/fixtures/demo";
import { AppError, type MatchingService } from "@/lib/contracts";
import { suggestPaths } from "@/services/paths";
import { rankMatches } from "@/services/ranking";

export const matching: MatchingService = {
  suggestPaths,
  findOpenings: async (_viewer, opts) => {
    if (opts?.scope === "42") return []; // the demo catalogue has no 42 offers
    return rankMatches(matches, { fitOnly: opts?.sortByFitOnly });
  },
  explainMatch: async (_viewer, jobId) => {
    const found = matches.find((m) => m.job.id === jobId);
    if (!found) throw new AppError("not-found", "Job not available");
    return found;
  },
};
