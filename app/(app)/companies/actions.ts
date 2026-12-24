"use server";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { companyFields, removeCompany, reviewCompany, submitCompany } from "@/services/companies";
import { identity } from "@/services/identity";
import { deleteNote, saveNote } from "@/services/notes";

export async function addCompanyAction(_previous: { message: string } | null, form: FormData) {
  let next: string;
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in from another tab, then try again: your answers are still here." };
    const facts = companyFields(form);
    const { companyId, known } = await submitCompany(viewer, facts);
    if (form.get("intent") === "publish" && viewer.isReviewer && !known) {
      await reviewCompany(viewer, companyId, facts.name, facts);
      next = "/companies?added=published";
    } else next = known ? `/companies/${encodeURIComponent(companyId)}?known=1` : "/companies?added=sent#yours";
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/", "layout");
  redirect(next, RedirectType.replace); // Back skips the form that was just sent
}

export async function removeCompanyAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  let result = "removed";
  try { await removeCompany(viewer, form.get("companyId")); }
  catch (e) { if (!(e instanceof AppError && e.code === "not-found")) throw e; result = "gone"; }
  revalidatePath("/", "layout");
  redirect(`/companies?added=${result}#yours`);
}

/** The student's private note. Null when it worked, else what to tell them. */
async function changeNote(companyId: unknown, change: (viewer: NonNullable<Awaited<ReturnType<typeof identity.getViewer>>>, id: string) => Promise<void>): Promise<string | null> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return "Your session ended. Sign in from another tab, then try again: your note is still here.";
    if (typeof companyId !== "string") return "This company is not available.";
    await change(viewer, companyId);
    revalidatePath(`/companies/${companyId}`);
    return null;
  } catch (e) { return e instanceof AppError ? e.message : "Could not save. Try again."; }
}
export async function saveNoteAction(companyId: unknown, input: unknown) { return changeNote(companyId, (viewer, id) => saveNote(viewer, id, input)); }
export async function deleteNoteAction(companyId: unknown) { return changeNote(companyId, deleteNote); }
