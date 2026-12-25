// UX-102: what the student is planning, working on or has finished. Private, until they tick My projects on their public profile.
import { z } from "zod";
import { AppError, type Viewer } from "@/lib/contracts";
import { Stage } from "@/lib/public-profile";
import { hasContact } from "@/lib/story";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { addManualProject } from "./projects";

export type Staged = { stage: Stage | null; about: string | null };
export async function projectStages(viewer: Viewer): Promise<Map<string, Staged>> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("projects").select("id,stage,about").eq("user_id", user.id).not("stage", "is", null);
  databaseFailure(error);
  return new Map((data ?? []).map((row) => [row.id as string, { stage: row.stage as Stage, about: row.about as string | null }]));
}
export const StageInput = z.strictObject({
  projectId: z.uuid().nullable(), name: z.string().trim().max(100), stage: Stage.nullable(),
  about: z.string().trim().max(160, "Keep the idea under 160 characters.").refine((v) => v.length !== 1, "Write a few words, or leave it empty.").refine((v) => !hasContact(v), "Remove links, emails, @names and phone numbers.").transform((v) => v || null),
});
/** No project id means a new project. No stage takes the project off the list and off the profile. */
export async function saveStage(viewer: Viewer, input: unknown): Promise<void> {
  const parsed = StageInput.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0].message);
  const { user } = await requireIdentitySession(viewer), { projectId, name, stage, about } = parsed.data;
  if (!projectId && !stage) throw new AppError("invalid", "Choose where the project stands.");
  const id = projectId ?? await addManualProject(viewer, name);
  // Students can't write to projects directly, so the owner is part of the query (ARCH-20).
  const { data, error } = await importClient().from("projects").update({ stage, about: stage && about }).eq("user_id", user.id).eq("id", id).select("id");
  databaseFailure(error);
  if (!data?.length) throw new AppError("not-found", "Project not available.");
}
