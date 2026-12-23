// Public reads for M2/M5. The practice fixtures remain until Y6.
import { PlacementSummary, PublicStory } from "@/lib/contracts";
import { companyColumns, parseCompany } from "./companies";
import { getSessionClient } from "./identity/client";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { matches, practice, stories } from "@/fixtures/demo";
import { AppError, type CommunityService } from "@/lib/contracts";

export const community: CommunityService = {
  getCompany: async (viewer, companyId) => {
    const { client } = await requireIdentitySession(viewer);
    const { data, error } = await client.from("companies").select(companyColumns)
      .eq("id", companyId).maybeSingle();
    databaseFailure(error);
    if (!data) throw new AppError("not-found", "Company not available");
    return parseCompany(data);
  },
  // Y3. Postgres counts and returns only groups of 3 or more, so a smaller number never reaches the app (ARCH-49 to 52).
  getPlacementSummaries: async (companyIds, field) => {
    if (!companyIds.length) return [];
    const { data, error } = await (await getSessionClient()).rpc("career_placements", { company_ids: companyIds, requested_field: field });
    databaseFailure(error);
    const counts = new Map((data ?? []).map((r: { company_id: string; contributors: number }) => [r.company_id, r.contributors]));
    return companyIds.map((companyId) => PlacementSummary.parse(
      counts.has(companyId) ? { visible: true, companyId, field, count: counts.get(companyId) } : { visible: false, companyId, field }));
  },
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
