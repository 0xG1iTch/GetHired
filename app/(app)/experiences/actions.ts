"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { saveExperience } from "@/services/experiences";
import { identity } from "@/services/identity";

export async function saveExperienceAction(_previous: { message: string } | null, form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "");
  const kind = text("kind");
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in from another tab, then save again: your answers are still here." };
    await saveExperience(viewer, {
      kind, companyName: text("companyName"),
      confirmedCompanyId: text("confirmedCompany") === "new" ? null : text("confirmedCompany"),
      field: text("field"), engagement: text("engagement"), roleTitle: text("roleTitle"), year: Number(text("year")),
      ...(kind === "work"
        ? { startedWork: form.get("startedWork") === "on", currentlyWorking: form.get("currentlyWorking") === "on" }
        : { stageReached: text("stageReached"), outcome: text("outcome") }),
    });
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/experiences");
  redirect("/profile?saved=experience");
}
