// M4, ARCH-20/34/44: saved choices always belong to the verified session.
import { Cities, Draft, Mission, Qualification, Enrollment } from "@/lib/mission";
import { z } from "zod";
import { AppError, Preferences, type Viewer } from "@/lib/contracts";
import { careerPaths, suggestPaths } from "./paths";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export const PathPreferences = z.object({
  pathId: z.string().nullable(),
  qualification: Qualification.optional(),
  enrollment: Enrollment.optional(),
  approved: z.boolean().optional(),
  draft: Draft.optional(),
  preferences: Preferences.extend({ cities: Cities }).strict(),
}).strict();
export type PathPreferences = z.infer<typeof PathPreferences>;
export async function getPreferences(viewer: Viewer): Promise<PathPreferences> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("profiles")
    .select("active_path_id,engagement,cities,remote_ok,start_from,min_monthly_mad,qualification,enrollment,mission_approved_at,mission_draft")
    .eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  const draft = Draft.safeParse(data?.mission_draft);
  return PathPreferences.parse({
    ...(data?.enrollment ? { enrollment: data.enrollment } : {}),
    ...(data?.qualification ? { qualification: data.qualification, approved: !!data.mission_approved_at } : {}),
    ...(draft.success ? { draft: draft.data } : {}),
    pathId: data?.active_path_id ?? null, preferences: {
    engagement: data?.engagement ?? "internship", cities: data?.cities ?? [],
    remoteOk: data?.remote_ok ?? false, startFrom: data?.start_from ?? null,
    minMonthlyMad: data?.min_monthly_mad ?? null,
  }});
}
export async function savePreferences(viewer: Viewer, input: PathPreferences) {
  const parsed = PathPreferences.safeParse(input);
  if (!parsed.success || (parsed.data.pathId !== null && !careerPaths.some(p => p.id === parsed.data.pathId))) {
    throw new AppError("invalid", "Choose a supported path and valid preferences.");
  }
  const { client, user } = await requireIdentitySession(viewer);
  const { pathId, preferences: prefs } = parsed.data;
  const { error } = await client.from("profiles").upsert({ user_id: user.id, active_path_id: pathId, mission_approved_at: null, mission_draft: null,
    engagement: prefs.engagement, cities: [...new Set(prefs.cities)], remote_ok: prefs.remoteOk,
    start_from: prefs.startFrom, min_monthly_mad: prefs.minMonthlyMad,
  }, { onConflict: "user_id" });
  databaseFailure(error);
}

// Only update the chosen path. A concurrent preference edit must survive.
export async function confirmSuggestedPath(viewer: Viewer, pathId: string) {
  const { client, user } = await requireIdentitySession(viewer);
  if (!careerPaths.some(p => p.id === pathId) || !(await suggestPaths(viewer)).some(p => p.pathId === pathId)) {
    throw new AppError("invalid", "Refresh your suggestions before choosing a path.");
  }
  const { data, error } = await client.from("profiles").update({ active_path_id: pathId })
    .eq("user_id", user.id).select("user_id").maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("not-found", "Profile unavailable.");
}

/** Any role on the career map. Everything else stays as it is, and the agent asks to confirm the changed search. */
export async function choosePath(viewer: Viewer, pathId: string) {
  if (!careerPaths.some(p => p.id === pathId)) throw new AppError("invalid", "Choose a role from the map.");
  const { client, user } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("profiles").upsert({ user_id: user.id, active_path_id: pathId }, { onConflict: "user_id", defaultToNull: false })).error);
}

// Draft writes leave the active search untouched. Approval saves the entire mission atomically.
export async function updateMission(viewer: Viewer, raw: unknown) {
  const change = z.discriminatedUnion("action", [
    z.object({ action: z.literal("cancel") }).strict(),
    z.object({ action: z.literal("draft"), draft: Draft }).strict(),
    z.object({ action: z.literal("approve"), mission: Mission }).strict(),
  ]).parse(raw);
  const mission = change.action === "approve" ? change.mission :
    change.action === "draft" ? change.draft.mission : null;
  if (mission && !careerPaths.some(p => p.id === mission.pathId)) throw new AppError("invalid","Unknown direction.");
  const { client, user } = await requireIdentitySession(viewer);
  const values = change.action === "approve" ? {
    active_path_id: change.mission.pathId, qualification: change.mission.qualification, enrollment: change.mission.enrollment ?? "unknown",
    engagement: change.mission.engagement, cities: [...new Set(change.mission.cities)],
    remote_ok: change.mission.remoteOk, start_from: change.mission.startFrom,
    min_monthly_mad: change.mission.minMonthlyMad, mission_approved_at: new Date().toISOString(),
    mission_draft: null,
  } : { mission_draft: change.action === "draft" ? change.draft : null };
  databaseFailure((await client.from("profiles").upsert({ user_id: user.id, ...values },
    { onConflict: "user_id", defaultToNull: false })).error);
}
