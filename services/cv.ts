// Owner: Aymane. The student's own CV text. Nothing here reads anyone else's, and no agent tool imports this file.
import { z } from "zod";
import { AppError, type Company, type Evidence, type Field, type Project, type Viewer } from "@/lib/contracts";
import { cvLength } from "@/lib/cv";
import { type CvJob, jobsIn, jobsToSave } from "@/lib/cv-jobs";
import type { Proof } from "@/lib/cv-tailor";
import { listCompanies } from "./companies";
import { listMyExperiences, saveExperience } from "./experiences";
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
/** Saves the jobs of the CV in My experiences: private, never counted and never shared (UX-75). A name we don't know may be read wrong,
 *  so the student adds that one, with its place in the list. */
export async function addCvJobs(viewer: Viewer, only: number | null = null, field: Field | null = null): Promise<void> {
  const [companies, worked] = await Promise.all([listCompanies(viewer), listMyExperiences(viewer)]);
  for (const job of jobsToSave((await cvJobs(viewer, companies)).map((job, at) => at === only ? { ...job, field: job.field ?? field } : job), worked, new Date().toISOString().slice(0, 10), only)) {
    try {
      await saveExperience(viewer, { kind: "work", startedWork: true, companyName: job.company, confirmedCompanyId: job.companyId, field: job.field, engagement: job.engagement, roleTitle: job.role, year: job.year, currentlyWorking: job.current, startedOn: job.from, endedOn: job.current ? null : job.to });
    } catch (e) { if (only !== null || !(e instanceof AppError)) throw e; } // one job we can't save never stops the others
  }
}
