"use server";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { reviewCompany } from "@/services/companies";
import { identity } from "@/services/identity";
import { addOffer, removeOffer, reviewOffer, shareOffer } from "@/services/offers";
import { readListing, type ReadResult } from "@/services/read-listing";

const ended = "Your session ended. Sign in from another tab, then try again: your answers are still here.";
const role = (id: string, result: string) => `/opportunities/${encodeURIComponent(id)}?offer=${result}`;

export async function readListingAction(text: string, anyway = false): Promise<ReadResult | { message: string }> {
  try {
    const viewer = await identity.getViewer();
    return viewer ? await readListing(viewer, text, anyway === true) : { message: ended };
  } catch (e) { return { message: e instanceof AppError ? e.message : "We could not read it. Fill in the form yourself." }; }
}

export async function addOfferAction(_previous: { message: string } | null, form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "").trim(), intent = text("intent");
  let next: string;
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: ended };
    const { jobId, known, newCompanyId } = await addOffer(viewer, {
      companyName: text("companyName"), confirmedCompanyId: text("confirmedCompany") === "new" ? null : text("confirmedCompany"),
      title: text("title"), field: text("field"), engagement: text("engagement"), city: text("city"), remote: text("place") === "remote", inMorocco: ["morocco", "remote"].includes(text("place")),
      requiredSkills: form.getAll("requiredSkills"), otherSkills: form.getAll("otherSkills"), preferredSkills: form.getAll("preferredSkills"), tasks: form.getAll("tasks"), educationText: text("educationText"),
      monthlyMad: text("monthlyMad") ? Number(text("monthlyMad")) : null, minYears: text("minYears") ? Number(text("minYears")) : null, startsOn: text("startsOn") || null, expiresOn: text("expiresOn") || null,
      applyUrl: text("applyUrl"), share: intent !== "private", different: form.get("different") === "on",
    });
    next = role(jobId, known ? "known" : intent === "private" ? "saved" : "sent");
    if (intent === "publish" && viewer.isReviewer && !known) {
      // The reviewer just confirmed the new company's name on the form. One that another student typed still waits on the Review page.
      try { if (newCompanyId) await reviewCompany(viewer, newCompanyId, text("companyName")); await reviewOffer(viewer, jobId, true, null); next = role(jobId, "published"); }
      catch (e) { if (!(e instanceof AppError && e.code === "invalid")) throw e; next = "/review?result=company-first"; }
    }
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/", "layout");
  redirect(next, RedirectType.replace); // Back skips the form that was just sent
}

/** Share it, or delete it. Both only work on the student's own offer. */
export async function changeOfferAction(_previous: { message: string } | null, form: FormData): Promise<{ message: string }> {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const id = String(form.get("jobId")), remove = form.get("change") === "delete";
  let result = remove ? "/opportunities?scope=mine&offer=deleted" : role(id, "sent");
  try { await (remove ? removeOffer(viewer, id) : shareOffer(viewer, id)); }
  catch (e) {
    if (e instanceof AppError && e.code === "invalid") return { message: e.message }; // it can't be shared as it is, and the page says why
    if (!(e instanceof AppError && e.code === "not-found")) throw e;
    result = "/opportunities?scope=mine&offer=gone";
  }
  revalidatePath("/", "layout");
  redirect(result);
}
