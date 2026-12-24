"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { skipOpenings } from "@/services/admin";
import { companyFields, reviewCompany } from "@/services/companies";
import { identity } from "@/services/identity";
import { reviewOffer } from "@/services/offers";
import { reviewQuestion } from "@/services/questions";

export async function reviewCompanyAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const approve = form.get("decision") === "approve";
  let result = approve ? "company-approved" : "company-refused";
  try { await reviewCompany(viewer, form.get("companyId"), approve ? form.get("name") : null, companyFields(form), form.get("reason")); }
  catch (e) { if (!(e instanceof AppError && ["not-found", "invalid"].includes(e.code))) throw e; result = e.code === "invalid" ? "company-invalid" : "gone"; }
  revalidatePath("/", "layout");
  redirect(`/review?result=${result}`);
}

export async function reviewOfferAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const approve = form.get("decision") === "approve";
  let result = approve ? "offer-published" : "offer-refused";
  try { await reviewOffer(viewer, form.get("jobId"), approve, form.get("reason")); }
  catch (e) { if (!(e instanceof AppError && ["not-found", "invalid"].includes(e.code))) throw e; result = e.code === "invalid" ? "offer-invalid" : "gone"; }
  revalidatePath("/", "layout");
  redirect(`/review?result=${result}`);
}

export async function reviewQuestionAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const approve = form.get("decision") === "approve";
  let result = approve ? "question-published" : "question-refused";
  try { await reviewQuestion(viewer, form.get("id"), approve ? null : form.get("reason") ?? ""); }
  catch (e) { if (!(e instanceof AppError && ["not-found", "invalid"].includes(e.code))) throw e; result = "gone"; }
  revalidatePath("/review"); revalidatePath("/(app)/companies/[companyId]", "page");
  redirect(`/review?result=${result}`);
}

export async function skipOpeningAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const { skipped } = await skipOpenings(viewer, [String(form.get("url"))], "Skipped on the Review page"); // checks that this is a reviewer
  revalidatePath("/review");
  redirect(`/review?result=${skipped.length ? "opening-skipped" : "gone"}`);
}
