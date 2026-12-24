"use server";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { Qualification } from "@/lib/mission";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { choosePath, savePreferences } from "@/services/preferences";
export async function choosePathAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const pathId = String(form.get("pathId"));
  await choosePath(viewer, pathId);
  revalidatePath("/", "layout");
  redirect(`/roadmap/${encodeURIComponent(pathId)}?chosen=1`, RedirectType.replace);
}
export async function savePathAction(_previous: { ok: boolean; message: string } | null, form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in to save your preferences." };
  try {
    await savePreferences(viewer, { qualification: Qualification.parse(form.get("qualification") ?? "unknown"), pathId: String(form.get("pathId") || "") || null, preferences: {
      engagement: String(form.get("engagement")) as "internship" | "job",
      cities: String(form.get("cities") || "").split(",").map(s => s.trim()).filter(Boolean),
      remoteOk: form.get("remoteOk") === "on", startFrom: String(form.get("startFrom") || "") || null,
      minMonthlyMad: form.get("minMonthlyMad") ? Number(form.get("minMonthlyMad")) : null,
    }});
    revalidatePath("/settings/career"); revalidatePath("/roadmap", "layout"); revalidatePath("/agent"); revalidatePath("/opportunities", "layout");
    return { ok: true, message: "Saved. Your shortlist now uses these preferences." };
  } catch (e) { return { ok: false, message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
}
