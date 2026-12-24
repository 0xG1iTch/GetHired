"use server";
import { revalidatePath } from "next/cache";
import { identity } from "@/services/identity";
import { confirmSuggestedPath } from "@/services/preferences";

// UX-36: only a student's explicit click invokes this action.
export async function confirmPath(pathId: string) {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return false;
    await confirmSuggestedPath(viewer, pathId);
    revalidatePath("/settings/career"); revalidatePath("/roadmap", "layout");
    revalidatePath("/agent"); revalidatePath("/opportunities", "layout");
    return true;
  } catch { return false; }
}
