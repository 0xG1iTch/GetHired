"use server";

import { revalidatePath } from "next/cache";
import { AppError, type Viewer } from "@/lib/contracts";
import { addSkillsByHand, confirmAllSuggestions, saveProjectSkills } from "@/services/evidence";
import { identity } from "@/services/identity";
import { saveStage } from "@/services/project-stage";
import { removeProject } from "@/services/projects";

export type ActionState = { ok: boolean; message: string } | null;

async function change(work: (viewer: Viewer) => Promise<string>): Promise<ActionState> {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in to update your skills." };
  try {
    const message = await work(viewer);
    for (const path of ["/settings/projects", "/settings/career", "/roadmap", "/agent", "/opportunities"]) revalidatePath(path);
    return { ok: true, message };
  } catch (error) {
    return { ok: false, message: error instanceof AppError ? error.message : "Could not save your skills. Try again." };
  }
}

export async function saveSkillsAction(projectId: string, skills: string[], custom: string[]): Promise<ActionState> {
  return change(async (viewer) => { await saveProjectSkills(viewer, projectId, skills, custom); return "Saved."; });
}

export async function removeProjectAction(projectId: string): Promise<ActionState> {
  return change(async (viewer) => { await removeProject(viewer, projectId); return "Removed."; });
}

export async function confirmAllAction(): Promise<ActionState> {
  return change(async (viewer) => `${await confirmAllSuggestions(viewer)} skills confirmed. Your job matches are updated.`);
}

export async function addByHandAction(_previous: ActionState, form: FormData): Promise<ActionState> {
  return change(async (viewer) => {
    await addSkillsByHand(viewer, String(form.get("name") ?? "").trim() || null, form.getAll("skill").map(String), form.getAll("customSkill").map(String));
    return "Added and confirmed.";
  });
}

export async function saveStageAction(input: unknown): Promise<ActionState> {
  return change(async (viewer) => { await saveStage(viewer, input); revalidatePath("/settings/profile"); return "Saved."; });
}
