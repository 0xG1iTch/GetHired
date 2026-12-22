// Owner: Aymane (A6: Mohamed). STUB on fictional data until A2, A6 and A7.
import { matches, pathSuggestions } from "@/fixtures/demo";
import { AppError, type MatchingService } from "@/lib/contracts";
import { rankMatches } from "@/services/ranking";

export const matching: MatchingService = {
  suggestPaths: async () => pathSuggestions,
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
