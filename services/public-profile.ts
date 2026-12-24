// Owner: Aymane. What other students see of a student, and the student's own switches for it. Closed by default (PROD-02).
import { AppError, type Viewer } from "@/lib/contracts";
import { closedProfile, PublicProfileInput, type PublicProfileSettings, StudentProfile } from "@/lib/public-profile";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export async function myPublicProfile(viewer: Viewer): Promise<PublicProfileSettings> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("public_profiles").select("isOpen:is_open,about,linkedin,website,shows").eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  return (data as PublicProfileSettings | null) ?? closedProfile;
}

export async function savePublicProfile(viewer: Viewer, input: unknown): Promise<void> {
  const parsed = PublicProfileInput.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0].message);
  const { client, user } = await requireIdentitySession(viewer), { isOpen, ...card } = parsed.data;
  databaseFailure((await client.from("public_profiles").upsert({ user_id: user.id, is_open: isOpen, ...card })).error);
}

/** Someone's profile as other students see it. Null when it is closed or doesn't exist: the reader can't tell which. */
export async function studentProfile(viewer: Viewer, login: string): Promise<StudentProfile | null> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("student_profile", { of_login: login });
  databaseFailure(error);
  return data ? StudentProfile.parse(data) : null;
}
