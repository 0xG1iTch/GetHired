"use server";
import { revalidatePath } from "next/cache";
import { AppError, Field } from "@/lib/contracts";
import { changeCareer } from "@/services/career-actions";
import { addCvJobs, deleteCv, saveCv } from "@/services/cv";
import { identity } from "@/services/identity";

/** Null when it worked, or what to tell the student. */
async function change(work: (viewer: NonNullable<Awaited<ReturnType<typeof identity.getViewer>>>) => Promise<void>): Promise<string | null> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return "Your session ended. Sign in from another tab, then try again.";
    await work(viewer);
  } catch (e) { return e instanceof AppError ? e.message : "Could not save. Try again."; }
  revalidatePath("/cv"); revalidatePath("/settings/experiences");
  return null;
}
export const saveCvAction = async (input: unknown) => change((viewer) => saveCv(viewer, input));
/** A new file: its text, then its jobs. Correcting a line later never brings back a job the student removed. */
export const addCvAction = async (input: unknown) => change(async (viewer) => { await saveCv(viewer, input); await addCvJobs(viewer); });
export const addCvJobAction = async (_: unknown, form: FormData) => change((viewer) => addCvJobs(viewer, Number(form.get("at")), Field.safeParse(form.get("field")).data ?? null));
/** One tap for all of them, on or off, and still its own choice: it shares no name and no story (PROD-02, UX-24, UX-98). */
export const countCvJobsAction = async (_: unknown, form: FormData) => change(async (viewer) => { for (const experienceId of form.getAll("experienceId")) await changeCareer(viewer, { action: "consent", experienceId, enabled: form.get("enabled") !== "false", what: "all" }); revalidatePath("/companies", "layout"); revalidatePath("/opportunities", "layout"); });
export const deleteCvAction = async () => change(deleteCv);
