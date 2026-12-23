"use server";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { personalPractice, type PersonalPractice } from "@/services/practice";

export async function practiceAction(_previous: unknown, form: FormData): Promise<PersonalPractice | { error: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { error: "Your session ended. Sign in, then try again." };
    return await personalPractice(viewer, String(form.get("jobId") ?? ""));
  } catch (e) { return { error: e instanceof AppError ? e.message : "That didn't work. Try again." }; }
}
