"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { deleteFeedback, sendFeedback } from "@/services/feedback";
import { identity } from "@/services/identity";

export async function sendFeedbackAction(_previous: unknown, form: FormData): Promise<{ sent: boolean; message: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { sent: false, message: "Your session ended. Sign in from another tab, then try again: your text is still here." };
    await sendFeedback(viewer, { kind: form.get("kind"), body: form.get("body") });
  } catch (e) { return { sent: false, message: e instanceof AppError ? e.message : "Could not send. Try again." }; }
  revalidatePath("/(app)/feedback", "page");
  return { sent: true, message: "Thank you. You can read our answer here." };
}
export async function deleteFeedbackAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await deleteFeedback(viewer, form.get("id"));
  revalidatePath("/(app)/feedback", "page");
}
