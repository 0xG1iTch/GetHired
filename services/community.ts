// Public reads for M2/M5. Placement and legacy practice fixtures remain for Y3/Y6.
import { Company, PublicStory } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { matches, placements, practice, stories } from "@/fixtures/demo";
import { AppError, type CommunityService } from "@/lib/contracts";

export const community: CommunityService = {
  getCompany: async (viewer, companyId) => {
    const { client } = await requireIdentitySession(viewer);
    const { data, error } = await client.from("companies").select("id,name,is_fictional,company_aliases(alias)")
      .eq("id", companyId).maybeSingle();
    databaseFailure(error);
    if (!data) throw new AppError("not-found", "Company not available");
    return Company.parse({ id: data.id, name: data.name, isFictional: data.is_fictional,
      aliases: data.company_aliases.map((a: {alias:string}) => a.alias) });
  },
  getPlacementSummaries: async (companyIds, field) =>
    companyIds.map((companyId) => placements.find((p) => p.companyId === companyId && p.field === field) ?? { visible: false, companyId, field }),
  getExperiences: async (viewer, companyId, field) => {
    const { client } = await requireIdentitySession(viewer);
    // RLS also lets authors and reviewers see drafts. Public reads always require approved.
    let query = client.from("story_versions")
      .select("id,revision,company_id,field,engagement,year,kind,application_route,stages,themes,assessment_format,advice")
      .eq("company_id", companyId).eq("status", "approved");
    if (field) query = query.eq("field", field);
    const { data, error } = await query.order("year", { ascending: false }).order("id");
    databaseFailure(error);
    return (data ?? []).map(row => PublicStory.parse({ ...row, companyId: row.company_id,
      applicationRoute: row.application_route, assessmentFormat: row.assessment_format }));
  },
  suggestPractice: async (_viewer, jobId) => {
    const found = matches.find((m) => m.job.id === jobId);
    if (!found) throw new AppError("not-found", "Job not available");
    if (stories.some((s) => s.companyId === found.job.companyId)) return practice;
    return { action: `Practise ${found.missing[0]}.`, why: "The listing asks for it.", sources: [{ kind: "job", id: jobId }] };
  },
};
