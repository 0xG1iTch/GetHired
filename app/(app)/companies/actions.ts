"use server";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { companyFields, removeCompany, reviewCompany, submitCompany } from "@/services/companies";
import { identity } from "@/services/identity";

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
