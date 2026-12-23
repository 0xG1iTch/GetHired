"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { updateMission } from "@/services/preferences";
import { restoreRole, skipRole } from "@/services/career-actions";
import { requireViewer } from "../viewer";

export async function missionAction(value: unknown) {
  const viewer = await requireViewer();
  try { await updateMission(viewer, value); }
  catch { return false; }
  revalidatePath("/", "layout");
  return true;
}

export async function feedbackAction(id: string, reason: string) {
  const viewer = await requireViewer();
  if (!z.uuid().safeParse(id).success) return false;
  try {
    if (reason === "restore") {
      await restoreRole(viewer,id);
    } else await skipRole(viewer, id, reason);
  } catch { return false; }
  revalidatePath("/agent");
  return true;
}
