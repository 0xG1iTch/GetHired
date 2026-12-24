"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { setExperienceChoice } from "@/services/experiences";
import { identity } from "@/services/identity";

// UX-90, UX-92. Each one is its own yes, and off again with the same tap.
export async function setChoiceAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  let closed = false;
  try { await setExperienceChoice(viewer, form.get("experienceId"), form.get("what"), form.get("enabled") === "true"); }
  catch (e) { if (!(e instanceof AppError && e.code === "invalid")) throw e; closed = true; }
  revalidatePath("/", "layout"); // the switch shows on company and offer pages too
  if (closed) redirect("/settings/experiences?story=closed");
}
