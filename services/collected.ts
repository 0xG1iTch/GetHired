// UX-94: what the team collected, for pages only. Never read by the counts, the ranking or the AI.
import type { CollectedStory } from "@/lib/collected";
import type { Viewer } from "@/lib/contracts";
import { databaseFailure, requireIdentitySession } from "./identity/session";

/** Newest first. The database shows published ones only. */
export async function collectedStories(viewer: Viewer, companyId?: string): Promise<CollectedStory[]> {
  const { client } = await requireIdentitySession(viewer);
  let query = client.from("collected_stories").select("id,company_id,title,kind,field,source,url,from_1337,year,route,steps,asked,ending,advice,companies!inner(name)").eq("published", true);
  if (companyId) query = query.eq("company_id", companyId);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(200);
  databaseFailure(error);
  return (data ?? []).map((s) => ({ id: `team-${s.id}`, companyId: s.company_id, where: (s.companies as unknown as { name: string }).name, kind: s.kind, field: s.field, role: s.title, route: s.route ?? "", steps: s.steps, asked: s.asked, prepared: [],
    end: s.ending ?? undefined, advice: s.advice ?? undefined, source: s.source, link: s.url, from1337: s.from_1337, year: s.year }));
}
