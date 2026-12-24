// Owner: Aymane. A student's private note about a company. No agent tool, count, reviewer page or story reads this table (ARCH-49).
import { AppError, type Viewer } from "@/lib/contracts";
import { NoteInput, type Note } from "@/lib/note";
import { ownSkills } from "@/lib/skills";
import { community } from "./community";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export async function myNote(viewer: Viewer, companyId: string): Promise<Note | null> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("company_notes").select("toldBy:told_by,body,kind,route,skills,year").eq("user_id", user.id).eq("company_id", companyId).maybeSingle();
  databaseFailure(error);
  return data && NoteInput.parse(data);
}

export async function saveNote(viewer: Viewer, companyId: string, input: unknown): Promise<void> {
  const parsed = NoteInput.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0].message);
  const company = await community.getCompany(viewer, companyId); // throws when this student can't see it
  const { client, user } = await requireIdentitySession(viewer), { toldBy, ...note } = parsed.data;
  databaseFailure((await client.from("company_notes").upsert({ ...note, told_by: toldBy, skills: ownSkills(parsed.data.skills)!, user_id: user.id, company_id: company.id }, { onConflict: "user_id,company_id" })).error);
}

export async function deleteNote(viewer: Viewer, companyId: string): Promise<void> {
  const { client, user } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("company_notes").delete().eq("user_id", user.id).eq("company_id", companyId)).error);
}
