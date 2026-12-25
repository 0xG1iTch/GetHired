// Owner: Aymane. UX-105: the published research every student reads. Reviewers write it in services/admin.ts.
import type { Viewer } from "@/lib/contracts";
import { Research } from "@/lib/research";
import { databaseFailure, requireIdentitySession } from "./identity/session";

/** The newest first. One row we can't read is left out, so it never empties the page. */
export async function listResearch(viewer: Viewer): Promise<Research[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("research").select("id,kind,title,detail,points,series,unit,skills,cv,source,url,published_on,data_from,checked_on").eq("published", true).order("published_on", { ascending: false }).order("created_at").limit(60);
  databaseFailure(error);
  return (data ?? []).flatMap((row) => Research.safeParse(row).data ?? []);
}
