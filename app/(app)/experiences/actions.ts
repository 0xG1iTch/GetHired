"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeCareer } from "@/services/career-actions";
import { deleteExperience } from "@/services/experiences";
import { identity } from "@/services/identity";

export async function deleteExperienceAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await deleteExperience(viewer, form.get("experienceId"));
  revalidatePath("/settings/experiences"); revalidatePath("/stories"); revalidatePath("/companies"); revalidatePath("/opportunities", "layout");
  redirect(form.get("from") === "stories" ? "/stories?story=deleted" : "/settings/experiences?story=deleted");
}

// Y3. Each consent is its own explicit choice, and turning it off is as easy as turning it on (UX-24, UX-26, UX-75).
export async function setCountedAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await changeCareer(viewer, { action: "consent", experienceId: form.get("experienceId"), enabled: form.get("enabled") === "true", what: form.get("what") === "skills" ? "skills" : "count" });
  revalidatePath("/settings/experiences"); revalidatePath("/companies"); revalidatePath("/opportunities", "layout");
}
