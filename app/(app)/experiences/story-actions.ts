"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { hideLogin, keepStory, reportStory, reviewStory, shareStory, submitStory, withdrawStory } from "@/services/stories";

const signedOut = "Your session ended. Sign in from another tab, then try again: your text is still here.";
const message = (e: unknown) => (e instanceof AppError ? e.message : "Could not save. Try again.");

export async function shareStoryAction(_previous: unknown, form: FormData): Promise<{ message: string }> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: signedOut };
    const shown = text("shown");
    if (shown !== "me" && shown !== "login" && shown !== "anonymous") return { message: "Choose who can read it." };
    const story = { applicationRoute: null, stages: [], themes: [], assessmentFormat: null, advice: text("story") };
    const what = text("what"), second = what === "friend" || what === "heard";
    if (!form.has("experienceId")) await shareStory(viewer, { toldBy: second ? what : "me", kind: second ? text("about") : what, companyName: text("companyName"), field: text("field"), engagement: text("engagement"), roleTitle: text("roleTitle"),
      currentlyWorking: form.get("currentlyWorking") === "on", confirmedCompanyId: text("confirmedCompany") === "new" ? null : text("confirmedCompany"), year: Number(text("year")), outcome: text("outcome") }, story, shown);
    else if (shown === "me") await keepStory(viewer, form.get("experienceId"), story);
    else await submitStory(viewer, form.get("experienceId"), story, shown === "login");
  } catch (e) { return { message: message(e) }; }
  revalidatePath("/stories", "layout"); revalidatePath("/settings/experiences"); revalidatePath("/companies", "layout");
  if (form.get("next") === "profile") redirect("/settings/projects?saved=experience"); // back to the first visit
  if (form.get("shown") === "me" && form.get("what") === "work") redirect("/settings/experiences?story=kept"); // their places, with the choice to be counted
  redirect(`/stories?story=${form.get("shown") === "me" ? "kept" : "sent"}`);
}

export async function hideLoginAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await hideLogin(viewer, form.get("experienceId"));
  revalidatePath("/stories", "layout"); revalidatePath("/companies", "layout"); revalidatePath("/opportunities", "layout");
  redirect("/stories?story=hidden");
}

export async function withdrawStoryAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await withdrawStory(viewer, form.get("experienceId"));
  revalidatePath("/stories", "layout"); revalidatePath("/settings/experiences"); revalidatePath("/opportunities", "layout");
  redirect("/stories?story=withdrawn");
}

export async function reportStoryAction(_previous: unknown, form: FormData): Promise<{ hidden?: string; message?: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in, then try again." };
    await reportStory(viewer, form.get("versionId"), form.get("reason"));
    return { hidden: "Thanks. This story is hidden until a reviewer checks it." };
  } catch (e) {
    // Withdrawn or already reported while this page was open: stop showing it (UX-E11).
    return e instanceof AppError && e.code === "not-found" ? { hidden: e.message } : { message: message(e) };
  }
}

export async function reviewStoryAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const approve = form.get("decision") === "approve";
  let result = approve ? "approved" : "refused";
  try { await reviewStory(viewer, form.get("versionId"), approve ? null : form.get("reason") ?? ""); }
  catch (e) { if (!(e instanceof AppError && e.code === "not-found")) throw e; result = "gone"; }
  revalidatePath("/review"); revalidatePath("/opportunities", "layout");
  redirect(`/review?result=${result}`);
}
