// M4, ARCH-20/34/44: saved choices always belong to the verified session.
import { z } from "zod";
import { AppError, Preferences, type Viewer } from "@/lib/contracts";
import { careerPaths, suggestPaths } from "./paths";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export const PathPreferences = z.object({
  pathId: z.string().nullable(),
  preferences: Preferences.extend({ cities: z.array(z.string().trim().min(1).max(80)).max(10) }).strict(),
}).strict();
export type PathPreferences = z.infer<typeof PathPreferences>;
export async function getPreferences(viewer: Viewer): Promise<PathPreferences> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("profiles")
    .select("active_path_id,engagement,cities,remote_ok,start_from,min_monthly_mad")
    .eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  return PathPreferences.parse({ pathId: data?.active_path_id ?? null, preferences: {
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
  const { error } = await client.from("profiles").upsert({ user_id: user.id, active_path_id: pathId,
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
