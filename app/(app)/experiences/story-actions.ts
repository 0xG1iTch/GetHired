"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError, type StoryContent } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { reportStory, reviewStory, saveDraft, submitStory, withdrawStory } from "@/services/stories";

const signedOut = "Your session ended. Sign in from another tab, then try again: your text is still here.";
const message = (e: unknown) => (e instanceof AppError ? e.message : "Could not save. Try again.");

export async function previewStoryAction(_previous: unknown, form: FormData): Promise<{ message?: string; content?: StoryContent }> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: signedOut };
    return { content: await saveDraft(viewer, form.get("experienceId"), {
      applicationRoute: text("applicationRoute") || null, stages: form.getAll("stages"),
      themes: text("themes").split(",").map((t) => t.trim()).filter(Boolean),
      assessmentFormat: text("assessmentFormat") || null, advice: text("advice") || null,
    }) };
  } catch (e) { return { message: message(e) }; }
}

export async function submitStoryAction(_previous: unknown, form: FormData): Promise<{ message: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: signedOut };
    if (form.get("confirmed") !== "on") return { message: "Confirm that the text names nobody first." };
    await submitStory(viewer, form.get("experienceId"), JSON.parse(String(form.get("previewed"))));
  } catch (e) { return { message: message(e) }; }
  revalidatePath("/settings/experiences", "layout");
  redirect("/settings/experiences?story=sent");
}

export async function withdrawStoryAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await withdrawStory(viewer, form.get("experienceId"));
  revalidatePath("/settings/experiences", "layout"); revalidatePath("/opportunities", "layout");
  redirect("/settings/experiences?story=withdrawn");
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
