// Owner: Aymane. STUB on fictional data until Y2 to Y6.
import { companies, matches, placements, practice, stories } from "@/fixtures/demo";
import { AppError, type CommunityService } from "@/lib/contracts";

export const community: CommunityService = {
  getCompany: async (_viewer, companyId) => {
    const found = companies.find((c) => c.id === companyId);
    if (!found) throw new AppError("not-found", "Company not available");
    return found;
  },
  getPlacementSummaries: async (companyIds, field) =>
    companyIds.map((companyId) => placements.find((p) => p.companyId === companyId && p.field === field) ?? { visible: false, companyId, field }),
  getExperiences: async (_viewer, companyId, field) => stories.filter((s) => s.companyId === companyId && (!field || s.field === field)),
  suggestPractice: async (_viewer, jobId) => {
    const found = matches.find((m) => m.job.id === jobId);
    if (!found) throw new AppError("not-found", "Job not available");
    if (stories.some((s) => s.companyId === found.job.companyId)) return practice;
    return { action: `Practise ${found.missing[0]}.`, why: "The listing asks for it.", sources: [{ kind: "job", id: jobId }] };
  },
};
