"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { reportQuestion, sendQuestion, withdrawQuestion } from "@/services/questions";

const refresh = () => revalidatePath("/(app)/companies/[companyId]", "page");
const message = (e: unknown) => (e instanceof AppError ? e.message : "Could not save. Try again.");

export async function sendQuestionAction(_previous: unknown, form: FormData): Promise<{ sent: boolean; message: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { sent: false, message: "Your session ended. Sign in from another tab, then try again: your text is still here." };
    const shared = { companyId: form.get("companyId"), text: form.get("text") };
    await sendQuestion(viewer, form.has("questionId") ? { kind: "answer", ...shared, questionId: form.get("questionId"), showLogin: form.get("showLogin") === "on" } : { kind: "question", ...shared });
  } catch (e) { return { sent: false, message: message(e) }; }
  refresh(); revalidatePath("/review");
  return { sent: true, message: "Sent. A reviewer reads it first, then students can see it here." };
}

export async function withdrawQuestionAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await withdrawQuestion(viewer, form.get("id"));
  refresh(); revalidatePath("/review");
}

export async function reportQuestionAction(_previous: unknown, form: FormData): Promise<{ hidden?: string; message?: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in, then try again." };
    await reportQuestion(viewer, form.get("id"), form.get("reason"));
    return { hidden: "Thanks. It is hidden until a reviewer checks it." };
  } catch (e) {
    // Withdrawn or already reported while this page was open: stop showing it (UX-E11).
    return e instanceof AppError && e.code === "not-found" ? { hidden: e.message } : { message: message(e) };
  }
}
