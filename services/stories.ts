// Owner: Aymane. Y4: write, preview, review, report and withdraw a story (ARCH-57 to 62, UX-24 to 30).
// The database decides who may do what: supabase/migrations/20261223180000_story_review.sql.
import { z } from "zod";
import { AppError, PublicStory, type StoryContent, type Viewer } from "@/lib/contracts";
import { refusalReasons, reportReasons, StoryInput } from "@/lib/story";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const Id = z.uuid();

function checkStory(input: unknown): StoryContent {
  const parsed = StoryInput.safeParse(input);
  if (parsed.success) return parsed.data;
  throw new AppError("invalid", parsed.error.issues.find((i) => i.code === "custom")?.message
    ?? "Check the form: up to 5 topics of 2 to 60 characters, and up to 600 characters of advice.");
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

/** Saves the private draft and returns the exact text readers would get (UX-25). */
export async function saveDraft(viewer: Viewer, experienceId: unknown, input: unknown): Promise<StoryContent> {
  const draft = checkStory(input);
  const { client, user } = await requireIdentitySession(viewer);
  refused((await client.from("stories").upsert({ user_id: user.id, experience_id: experienceId, draft }, { onConflict: "experience_id" })).error);
  return draft;
}
export async function submitStory(viewer: Viewer, experienceId: unknown, previewed: unknown) {
  const content = checkStory(previewed);
  await change(viewer, "submit_story", experienceId, (id) => ({ for_experience: id, content }));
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

export type StoryToReview = PublicStory & { companyName: string | null; reported: boolean; reasons: string[]; isMine: boolean };

export async function listStoriesToReview(viewer: Viewer): Promise<StoryToReview[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("story_versions")
    .select("id,revision,status,company_id,field,engagement,year,kind,application_route,stages,themes,assessment_format,advice,companies(name),stories(id),story_reports(reason)")
    .in("status", ["submitted", "reported"]).order("id");
  databaseFailure(error);
  return (data ?? []).map((row) => ({
    ...PublicStory.parse({ ...row, companyId: row.company_id, applicationRoute: row.application_route, assessmentFormat: row.assessment_format }),
    // Row rules decide these two: an unreviewed company has no name here, and only the author's own story comes back.
    companyName: (row.companies as unknown as { name: string } | null)?.name ?? null,
    isMine: row.stories !== null,
    reported: row.status === "reported",
    reasons: row.story_reports.map((r) => r.reason),
  }));
}
