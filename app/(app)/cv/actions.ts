"use server";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/contracts";
import { deleteCv, saveCv } from "@/services/cv";
import { identity } from "@/services/identity";

/** Null when it worked, or what to tell the student. */
async function change(work: (viewer: NonNullable<Awaited<ReturnType<typeof identity.getViewer>>>) => Promise<void>): Promise<string | null> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return "Your session ended. Sign in from another tab, then try again.";
    await work(viewer);
  } catch (e) { return e instanceof AppError ? e.message : "Could not save. Try again."; }
  revalidatePath("/cv");
  return null;
}
export const saveCvAction = async (input: unknown) => change((viewer) => saveCv(viewer, input));
export const deleteCvAction = async () => change(deleteCv);
