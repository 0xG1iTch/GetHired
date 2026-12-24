"use server";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { savePublicProfile } from "@/services/public-profile";

export async function savePublicProfileAction(_previous: unknown, form: FormData): Promise<{ message: string; saved?: true }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in from another tab, then try again." };
    const text = (name: string) => String(form.get(name) ?? "");
    await savePublicProfile(viewer, { isOpen: text("open") === "yes", about: text("about"), linkedin: text("linkedin"), website: text("website"), shows: form.getAll("shows") });
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/", "layout");
  return { saved: true, message: "Saved. The preview below is up to date." };
}
