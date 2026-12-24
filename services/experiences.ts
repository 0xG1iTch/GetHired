// Owner: Aymane. Y2: a student's private record of where they worked or applied (PROD-01, PROD-02, UX-13 to UX-17).
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError, Engagement, Experience, Field, Slug, type Viewer } from "@/lib/contracts";
import { applicationOutcomes, findCompany, stages, fieldLabels } from "@/lib/experience";
import { storyLabel, type ToldBy, toldBys } from "@/lib/story";
import { listCompanies } from "./companies";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { myPublicProfile } from "./public-profile";

const shared = {
  companyName: z.string().trim().min(2).max(100),
  confirmedCompanyId: Slug.nullable(), // what the student confirmed on screen; null = "add it as a new company"
  field: Field,
  engagement: Engagement,
  roleTitle: z.string().trim().min(2).max(100),
  year: z.number().int().min(2018).refine((y) => y <= new Date().getFullYear()),
};
// Strict: an application can't carry "I started", and work can't be saved without it (UX-14, UX-16).
const ExperienceInput = z.discriminatedUnion("kind", [
  z.strictObject({ ...shared, kind: z.literal("work"), startedWork: z.literal(true), currentlyWorking: z.boolean(), startedOn: z.iso.date().nullable().default(null), endedOn: z.iso.date().nullable().default(null) }),
  z.strictObject({ ...shared, kind: z.literal("application"), stageReached: z.enum(stages).nullable(), outcome: z.enum(applicationOutcomes) }),
  // A friend's place, or something heard. It carries no "I started", and the database refuses one that would count (PROD-03).
  z.strictObject({ ...shared, kind: z.literal("told"), about: z.enum(["work", "application"]), toldBy: z.enum(toldBys).exclude(["me"]) }),
]);

/** Returns the new record's ID. */
export async function saveExperience(viewer: Viewer, input: unknown): Promise<string> {
  const parsed = ExperienceInput.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", "Check the form: every question needs an answer, and the year can't be in the future.");
  const e = parsed.data;
  const { client, user } = await requireIdentitySession(viewer);

  const known = findCompany(e.companyName, await listCompanies(viewer));
  if ((known?.id ?? null) !== e.confirmedCompanyId) throw new AppError("invalid", "Confirm the company and field, then save again.");
  const companyId = known?.id ?? `suggested-${randomUUID()}`;
  if (!known) {
    // Row rules show a student only the unreviewed companies they typed themselves.
    const { count, error: counting } = await client.from("companies").select("id", { count: "exact", head: true }).eq("reviewed", false);
    databaseFailure(counting);
    if ((count ?? 0) >= 10) throw new AppError("invalid", "You added 10 new companies that are still waiting for review. Try again once they are checked.");
    // Students can't write companies. Unreviewed: only its author sees it, and Y3 must leave it out of counts (ARCH-E6).
    const { error } = await importClient().from("companies").insert({ id: companyId, name: e.companyName, reviewed: false });
    databaseFailure(error);
  }

  // aggregate_consent is not sent: the database default is false, and asking for it is Y3.
  const id = randomUUID();
  const { error } = await client.from("experiences").insert({
    id, user_id: user.id, company_id: companyId, field: e.field, engagement: e.engagement, role_title: e.roleTitle, year: e.year, kind: e.kind === "told" ? e.about : e.kind,
    ...(e.kind === "told" ? { told_by: e.toldBy, started_work: false, outcome: "pending" }
      : e.kind === "work"
      ? { started_work: true, currently_working: e.currentlyWorking, outcome: "started", started_on: e.startedOn, ended_on: e.endedOn }
      : { started_work: false, stage_reached: e.stageReached, outcome: e.outcome }),
  });
  if (error && !known) await importClient().from("companies").delete().eq("id", companyId);
  if (error?.code === "23505") throw new AppError("invalid", "You already saved this experience.");
  databaseFailure(error);
  return id;
}

export type StoryPlace = { toldBy: string; kind: string; companyName: string; confirmedCompanyId: string | null; field: string; engagement: string; year: number; outcome: string; roleTitle?: string; currentlyWorking?: boolean };
/** The private record a story hangs on. The same place is reused, so a story never adds a second job to a student's experience. */
export async function placeForStory(viewer: Viewer, place: StoryPlace): Promise<{ id: string; isNew: boolean }> {
  const { toldBy, kind, field, engagement, year } = place;
  const company = findCompany(place.companyName, await listCompanies(viewer))?.id;
  const same = (await listMyExperiences(viewer)).filter((e) => e.toldBy === toldBy && e.companyId === company && e.kind === kind && e.field === field && e.engagement === engagement && e.year === year);
  const free = same.find((e) => !e.story.label); // one with a text, even a private or withdrawn one, is changed under My stories, never written over
  if (free) return { id: free.id, isNew: false };
  if (same.length && toldBy === "me") throw new AppError("invalid", "You already have a story about this place. Change it under My stories.");
  const { companyName, confirmedCompanyId, outcome } = place;
  const roleTitle = place.roleTitle || `${fieldLabels[field as Field] ?? field}, ${engagement}`;
  return { isNew: true, id: await saveExperience(viewer, { companyName, confirmedCompanyId, field, engagement, year, roleTitle,
    ...(toldBy !== "me" ? { kind: "told", about: kind, toldBy } : kind === "work" ? { kind, startedWork: true, currentlyWorking: !!place.currentlyWorking } : { kind, stageReached: null, outcome }) }) };
}

/** UX-90, UX-92: two separate choices, each off until the student turns it on. The database refuses one that doesn't fit the record. */
const choices = { ask: "open_to_questions", refused: "refused_skills_consent" } as const;
export async function setExperienceChoice(viewer: Viewer, experienceId: unknown, what: unknown, enabled: boolean): Promise<void> {
  const parsed = z.object({ id: z.uuid(), what: z.enum(["ask", "refused"]) }).safeParse({ id: experienceId, what });
  if (!parsed.success) throw new AppError("not-found", "Experience unavailable.");
  if (enabled && parsed.data.what === "ask" && !(await myPublicProfile(viewer)).isOpen) throw new AppError("invalid", "Open your public profile first.");
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("experiences").update({ [choices[parsed.data.what]]: enabled }).eq("id", parsed.data.id).eq("user_id", user.id).select("id").maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("not-found", "Experience unavailable.");
}

/** Removes the record, and with it the student's place in the count and their story: the database cascades (UX-26, ARCH-53). */
export async function deleteExperience(viewer: Viewer, experienceId: unknown): Promise<void> {
  const id = z.uuid().safeParse(experienceId);
  if (!id.success) return;
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("experiences").delete().eq("id", id.data).eq("user_id", user.id).select("company_id").maybeSingle();
  databaseFailure(error);
  // A company only this record used goes too. The foreign key keeps one that is still in use, so that refusal is expected.
  if (data) await importClient().from("companies").delete().eq("id", data.company_id).eq("reviewed", false);
}

export type MyExperience = Experience & { startedOn: string | null; endedOn: string | null; toldBy: ToldBy; skillsConsent: boolean; historyConsent: boolean; openToQuestions: boolean; refusedSkillsConsent: boolean; companyName: string; companyReviewed: boolean; companyFictional: boolean;
  story: { showsLogin: boolean; label: string | null; draft: unknown; published: boolean; canWithdraw: boolean } };

export async function listMyExperiences(viewer: Viewer): Promise<MyExperience[]> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("experiences")
    .select("id,company_id,field,engagement,role_title,year,started_on,ended_on,kind,told_by,started_work,currently_working,stage_reached,outcome,aggregate_consent,skills_consent,history_consent,open_to_questions,refused_skills_consent,companies(name,reviewed,is_fictional),stories(draft,show_login,story_versions(status,revision,refusal))")
    .eq("user_id", user.id).order("year", { ascending: false }).order("created_at", { ascending: false });
  databaseFailure(error);
  return (data ?? []).map((row) => {
    // supabase-js types a to-one join as a list; the API returns one object.
    const company = row.companies as unknown as { name: string; reviewed: boolean; is_fictional: boolean };
    const story = [row.stories].flat()[0]; // at most one per experience
    const versions = story?.story_versions ?? [], statuses = versions.map((v) => v.status as string);
    const refusal = versions.reduce<(typeof versions)[number] | null>((a, b) => (a && a.revision > b.revision ? a : b), null)?.refusal ?? null;
    return {
      ...Experience.parse({ id: row.id, companyId: row.company_id, field: row.field, engagement: row.engagement, roleTitle: row.role_title,
        year: row.year, kind: row.kind, startedWork: row.started_work, currentlyWorking: row.currently_working,
        stageReached: row.stage_reached, outcome: row.outcome, aggregateConsent: row.aggregate_consent }),
      startedOn: row.started_on, endedOn: row.ended_on, toldBy: row.told_by as ToldBy, skillsConsent: row.skills_consent, historyConsent: row.history_consent, openToQuestions: row.open_to_questions, refusedSkillsConsent: row.refused_skills_consent, companyName: company.name, companyReviewed: company.reviewed, companyFictional: company.is_fictional,
      story: { showsLogin: !!story?.show_login, label: storyLabel(statuses, !!story, refusal, !!story?.show_login), draft: story?.draft, published: statuses.includes("approved"), canWithdraw: statuses.some((s) => s !== "withdrawn") },
    };
  });
}
