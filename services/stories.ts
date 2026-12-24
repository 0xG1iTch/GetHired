// Owner: Aymane. Y4: write, review, report and withdraw a story (ARCH-57 to 62, UX-24 to 30).
// The database decides who may do what: supabase/migrations/20261223180000_story_review.sql.
import { z } from "zod";
import { AppError, PublicStory, type StoryContent, type Viewer } from "@/lib/contracts";
import { refusalReasons, reportReasons, storyLength, StoryInput, type ToldBy } from "@/lib/story";
import { deleteExperience, placeForStory, type StoryPlace } from "./experiences";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const Id = z.uuid();

function checkStory(input: unknown): StoryContent {
  const parsed = StoryInput.safeParse(input);
  if (parsed.success) return parsed.data;
  throw new AppError("invalid", parsed.error.issues.find((i) => i.code === "custom")?.message
    ?? `Write between 2 and ${storyLength} characters.`);
}
function refused(error: { code?: string } | null) {
  // 42501: a function or policy said no. 23503: not the student's own experience.
  if (error?.code === "42501" || error?.code === "23503") throw new AppError("not-found", "This story isn't available any more.");
  databaseFailure(error);
}
async function change(viewer: Viewer, name: string, id: unknown, args: (id: string) => Record<string, unknown>) {
  const parsed = Id.safeParse(id);
  if (!parsed.success) throw new AppError("not-found", "This story isn't available any more.");
  const { client } = await requireIdentitySession(viewer);
  refused((await client.rpc(name, args(parsed.data))).error);
}

/** Sends one text to review, with the author's choice to show their 42 login or not. */
export async function submitStory(viewer: Viewer, experienceId: unknown, input: unknown, showLogin: boolean) {
  const content = checkStory(input);
  await change(viewer, "submit_story", experienceId, (id) => ({ for_experience: id, content, with_login: showLogin }));
}
/** Keeps a story for its author alone: a draft without a version, which no reviewer and no reader can open. One that was shared is taken back first. */
export async function keepStory(viewer: Viewer, experienceId: unknown, input: unknown) {
  const draft = checkStory(input);
  await withdrawStory(viewer, experienceId);
  const { client, user } = await requireIdentitySession(viewer);
  refused((await client.from("stories").upsert({ user_id: user.id, experience_id: Id.parse(experienceId), draft, show_login: false }, { onConflict: "experience_id" })).error);
}
/** A first story: finds or saves the private record it belongs to, then keeps or sends it. A refused story leaves no record behind. */
export async function shareStory(viewer: Viewer, place: StoryPlace, input: { advice: string }, reader: "me" | "anonymous" | "login") {
  const placeOnly = reader === "me" && place.toldBy === "me" && place.kind === "work" && !input.advice;
  if (!placeOnly) checkStory(input);
  const { id, isNew } = await placeForStory(viewer, place);
  if (placeOnly) return;
  try { await (reader === "me" ? keepStory(viewer, id, input) : submitStory(viewer, id, input, reader === "login")); }
  catch (e) { if (isNew) await deleteExperience(viewer, id); throw e; }
}
/** Takes the login off a story at once, without a new review. */
export async function hideLogin(viewer: Viewer, experienceId: unknown) {
  const { client, user } = await requireIdentitySession(viewer);
  refused((await client.from("stories").update({ show_login: false }).eq("experience_id", Id.parse(experienceId)).eq("user_id", user.id)).error);
}
export type Author = { login: string; hasProfile: boolean };
/** The 42 login of each story whose author shows it, and whether their profile can be opened. For pages only: never pass it to the AI. */
export async function storyAuthors(viewer: Viewer, versions: string[]): Promise<Map<string, Author>> {
  if (!versions.length) return new Map();
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("story_authors", { versions });
  databaseFailure(error);
  return new Map((data ?? []).map((r: { version_id: string; login: string; has_profile: boolean }) => [r.version_id, { login: r.login, hasProfile: r.has_profile }]));
}
export const withdrawStory = (viewer: Viewer, experienceId: unknown) =>
  change(viewer, "withdraw_story", experienceId, (id) => ({ for_experience: id }));
/** Publishes one exact version, or sends it back with a reason the author reads. */
export async function reviewStory(viewer: Viewer, versionId: unknown, refusal: unknown = null) {
  const reason = z.enum(refusalReasons).nullable().safeParse(refusal);
  if (!reason.success) throw new AppError("invalid", "Choose a reason.");
  await change(viewer, "review_story", versionId, (id) => ({ version: id, approve: !reason.data, reason: reason.data }));
}

export async function reportStory(viewer: Viewer, versionId: unknown, reason: unknown) {
  const parsed = z.object({ versionId: Id, reason: z.enum(reportReasons) }).safeParse({ versionId, reason });
  if (!parsed.success) throw new AppError("invalid", "Choose a reason.");
  const { client, user } = await requireIdentitySession(viewer);
  // No .select(): a reporter can't read reports back. A trigger hides the story in the same transaction.
  const { error } = await client.from("story_reports").insert({ version_id: parsed.data.versionId, reporter_id: user.id, reason: parsed.data.reason });
  if (error?.code === "23505") throw new AppError("invalid", "You already reported this version, and a reviewer kept it.");
  if (error?.code === "RL001") throw new AppError("invalid", "You can report 5 stories a day. Try again tomorrow.");
  refused(error);
}

export type StoryToReview = PublicStory & { toldBy: ToldBy; companyName: string | null; reported: boolean; reasons: string[]; isMine: boolean };

export async function listStoriesToReview(viewer: Viewer): Promise<StoryToReview[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("story_versions")
    .select("id,revision,status,company_id,field,engagement,year,kind,told_by,application_route,stages,themes,assessment_format,advice,companies(name),stories(id),story_reports(reason)")
    .in("status", ["submitted", "reported"]).order("id");
  databaseFailure(error);
  return (data ?? []).map((row) => ({
    ...PublicStory.parse({ ...row, companyId: row.company_id, applicationRoute: row.application_route, assessmentFormat: row.assessment_format }),
    toldBy: row.told_by as ToldBy,
    // Row rules decide these two: an unreviewed company has no name here, and only the author's own story comes back.
    companyName: (row.companies as unknown as { name: string } | null)?.name ?? null,
    isMine: row.stories !== null,
    reported: row.status === "reported",
    reasons: row.story_reports.map((r) => r.reason),
  }));
}
