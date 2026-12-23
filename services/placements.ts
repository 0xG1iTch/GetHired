import { PlacementSummary, type Field, type Viewer } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./identity/session";

// A7. Only the thresholded result leaves Postgres. No caching after consent changes.
export async function realPlacements(viewer: Viewer, ids: string[], field: Field) {
  if (!ids.length) return [];
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("career_placements",{ company_ids:ids, requested_field:field });
  databaseFailure(error);
  return (data ?? []).map((r: {company_id:string; contributors:number}) =>
    PlacementSummary.parse({ visible:true, companyId:r.company_id, field, count:r.contributors }));
}
