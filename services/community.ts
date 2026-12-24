// Public reads for M2/M5: companies, counts, approved stories and practice.
import { PlacementSummary, PublicStory, type Company, type Viewer } from "@/lib/contracts";
import { companyColumns, parseCompany } from "./companies";
import { getSessionClient } from "./identity/client";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { personalPractice } from "./practice";
import { AppError, type CommunityService } from "@/lib/contracts";
import type { ToldBy } from "@/lib/story";
import { historyOf } from "@/lib/experience";

// The published text of a story. Never add an owner or reviewer column (CON-05).
export const storyColumns = "id,revision,company_id,field,engagement,year,kind,application_route,stages,themes,assessment_format,advice";
export const parseStory = (row: Record<string, unknown>) => PublicStory.parse({ ...row, companyId: row.company_id,
  applicationRoute: row.application_route, assessmentFormat: row.assessment_format });

export type ToldStory = PublicStory & { toldBy: ToldBy };
export type StoryWithCompany = ToldStory & { companyName: string; isFictional: boolean };
/** Every published story, newest first, so a student can read them without knowing the company. */
export async function publishedStories(viewer: Viewer): Promise<StoryWithCompany[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("story_versions").select(`${storyColumns},told_by,companies(name,is_fictional)`).eq("status", "approved").order("year", { ascending: false }).order("id").limit(200);
  databaseFailure(error);
  return (data ?? []).map((row) => {
    const { companies, ...story } = row as unknown as Record<string, unknown> & { companies: { name: string; is_fictional: boolean } };
    return { ...parseStory(story), toldBy: story.told_by as ToldBy, companyName: companies.name, isFictional: companies.is_fictional };
  });
}

/** What students heard about a company from someone else. For pages only: the agent and the practice tips read first-hand stories. */
export async function secondHandStories(viewer: Viewer, companyId: string, field?: string): Promise<ToldStory[]> {
  const { client } = await requireIdentitySession(viewer);
  let query = client.from("story_versions").select(`${storyColumns},told_by`).eq("company_id", companyId).eq("status", "approved").neq("told_by", "me");
  if (field) query = query.eq("field", field);
  const { data, error } = await query.order("year", { ascending: false }).order("id");
  databaseFailure(error);
  return (data ?? []).map((row) => ({ ...parseStory(row), toldBy: row.told_by as ToldBy }));
}

/** Companies with at least one published story, so a story is findable even where nobody is hiring. */
export async function companiesWithStories(viewer: Viewer): Promise<Company[]> {
  const { client } = await requireIdentitySession(viewer);
  // shortcut: reads up to 1000 approved stories, move the grouping into Postgres beyond that.
  const { data, error } = await client.from("story_versions").select("company_id").eq("status", "approved");
  databaseFailure(error);
  const ids = [...new Set((data ?? []).map((r) => r.company_id as string))];
  if (!ids.length) return [];
  const found = await client.from("companies").select(companyColumns).in("id", ids).order("name");
  databaseFailure(found.error);
  return (found.data ?? []).map(parseCompany);
}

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
      .select(storyColumns)
      .eq("company_id", companyId).eq("status", "approved").eq("told_by", "me");
    if (field) query = query.eq("field", field);
    const { data, error } = await query.order("year", { ascending: false }).order("id");
    databaseFailure(error);
    return (data ?? []).map(parseStory);
  },
  suggestPractice: async (viewer, jobId) => (await personalPractice(viewer, jobId)).practice,
};

/** How many 1337 students worked here, the years and types at least 3 of them share. Postgres hides every smaller group (ARCH-52, UX-98). */
export async function workHistory(viewer: Viewer, companyId: string): Promise<ReturnType<typeof historyOf>> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("work_history", { company: companyId });
  databaseFailure(error);
  return historyOf(data);
}

/** Skills at least 3 consenting students hired here share, from the last 3 years. Postgres returns names only: no numbers, no people (ARCH-52, UX-75). */
export async function hiredSkills(viewer: Viewer, companyId: string): Promise<string[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("hired_skills", { company: companyId });
  databaseFailure(error);
  return (data ?? []).map((row: { skill: string }) => row.skill);
}
