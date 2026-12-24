"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { changeCareer } from "@/services/career-actions";
import { deleteExperience, saveExperience } from "@/services/experiences";
import { identity } from "@/services/identity";

export async function saveExperienceAction(_previous: { message: string } | null, form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "");
  const kind = text("kind");
  let id: string;
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in from another tab, then save again: your answers are still here." };
    id = await saveExperience(viewer, {
      kind, companyName: text("companyName"),
      confirmedCompanyId: text("confirmedCompany") === "new" ? null : text("confirmedCompany"),
      field: text("field"), engagement: text("engagement"), roleTitle: text("roleTitle"), year: Number(text("year")),
      ...(kind === "work"
        ? { startedWork: form.get("startedWork") === "on", currentlyWorking: form.get("currentlyWorking") === "on" }
        : { stageReached: text("stageReached"), outcome: text("outcome") }),
    });
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/settings/experiences");
  redirect(form.get("next") === "story" ? `/settings/experiences/${id}/story` : "/settings/projects?saved=experience");
}

export async function deleteExperienceAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await deleteExperience(viewer, form.get("experienceId"));
  revalidatePath("/settings/experiences"); revalidatePath("/companies"); revalidatePath("/opportunities", "layout");
  redirect("/settings/experiences?story=deleted");
}

// Y3. Consent is its own explicit choice, and turning it off is as easy as turning it on (UX-24, UX-26).
export async function setCountedAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await changeCareer(viewer, { action: "consent", experienceId: form.get("experienceId"), enabled: form.get("enabled") === "true" });
  revalidatePath("/settings/experiences"); revalidatePath("/companies"); revalidatePath("/opportunities", "layout");
}
