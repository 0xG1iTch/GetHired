// Owner: Aymane. The student's own CV text. Nothing here reads anyone else's, and no agent tool imports this file.
import { z } from "zod";
import { AppError, type Company, type Evidence, type Project, type Viewer } from "@/lib/contracts";
import { cvLength } from "@/lib/cv";
import { type CvJob, jobsIn } from "@/lib/cv-jobs";
import type { Proof } from "@/lib/cv-tailor";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const Input = z.strictObject({ body: z.string().trim().min(40, "That is too short to be a CV. Paste all of it.").max(cvLength, "That is longer than a CV. Keep it to a few pages."),
  source: z.enum(["pdf", "word", "text"]), columns: z.int().min(1).max(4).nullable() });
export type MyCv = z.infer<typeof Input> & { savedOn: string };

export async function myCv(viewer: Viewer): Promise<MyCv | null> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("cvs").select("body,source,columns,savedOn:saved_on").eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  return data as MyCv | null;
}
export async function saveCv(viewer: Viewer, input: unknown): Promise<void> {
  const parsed = Input.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0].message);
  const { client, user } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("cvs").upsert({ ...parsed.data, user_id: user.id, saved_on: new Date().toISOString().slice(0, 10) })).error);
}
export async function deleteCv(viewer: Viewer): Promise<void> {
  const { client, user } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("cvs").delete().eq("user_id", user.id)).error);
}
/** Confirmed skills by project: the only facts a tailored CV or a message may add (PROD-06). */
export const proofOf = (rows: readonly Evidence[], projects: readonly Pick<Project, "id" | "name">[]): Proof[] => projects
  .map(({ id, name }) => ({ project: name, skills: [...new Set(rows.filter((row) => row.projectId === id && row.status === "confirmed").map((row) => row.skill))] })).filter((one) => one.skills.length);

/** The jobs in the student's own CV, in its order. A page opens one by its place in this list. */
export const cvJobs = async (viewer: Viewer, companies: Company[]): Promise<CvJob[]> => jobsIn((await myCv(viewer))?.body ?? "", companies, new Date().getFullYear());
