"use server";

import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/contracts";
import { addManualEvidence, evidence } from "@/services/evidence";
import { identity } from "@/services/identity";

export type ActionState = {
  ok: boolean;
  message: string;
} | null;

export async function setEvidenceStatusAction(
  evidenceId: string,
  status: "confirmed" | "rejected",
): Promise<ActionState> {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in to update your skills." };

  try {
    await evidence.setEvidenceStatus(viewer, evidenceId, status);
    revalidatePath("/profile");
    revalidatePath("/paths");
    revalidatePath("/agent"); revalidatePath("/opportunities");
    return {
      ok: true,
      message: status === "confirmed" ? "Skill confirmed." : "Skill rejected.",
    };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Could not update that skill.";
    return { ok: false, message };
  }
}

export async function addManualEvidenceAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in to add a skill." };

  try {
    await addManualEvidence(viewer, {
      projectId: String(formData.get("projectId") ?? ""),
      skill: String(formData.get("skill") ?? ""),
      claim: String(formData.get("claim") ?? ""),
      sourceRef: String(formData.get("sourceRef") ?? ""),
    });
    revalidatePath("/profile");
    revalidatePath("/paths");
    revalidatePath("/agent"); revalidatePath("/opportunities");
    return { ok: true, message: "Added and confirmed your skill." };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Check the fields and try again.";
    return { ok: false, message };
  }
}

export async function proposeEvidenceAction(projectId: string): Promise<ActionState> {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in to suggest skills." };

  try {
    const proposed = await evidence.proposeEvidence(viewer, projectId);
    revalidatePath("/profile");
    return {
      ok: true,
      message:
        proposed.length > 0
          ? `Found ${proposed.length} proposed ${proposed.length === 1 ? "skill" : "skills"} to review.`
          : "No new skills proposed for this project yet.",
    };
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Could not suggest skills right now. You can add them by hand below.";
    return { ok: false, message };
  }
}
