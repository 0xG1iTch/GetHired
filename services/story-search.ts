// RAG over student stories: find the approved ones closest in meaning to a question, for the agent to answer from.
// Vectors only choose the stories. The text is then read with the student's own session, so RLS decides again.
import { cosineSimilarity, embed, embedMany } from "ai";
import { z } from "zod";
import { AppError, type PublicStory, type Viewer } from "@/lib/contracts";
import { logAiFailure } from "@/lib/ai-failure";
import { createEmbedderFromEnv } from "@/lib/model";
import { formStories, formStoryText, type FormStory } from "@/lib/survey";
import { parseStory, storyColumns } from "./community";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const FOUND = 5;
const Question = z.string().trim().min(3).max(300);
export type FoundStory = PublicStory & { companyName: string; isFictional: boolean };
/** `formStories`: anonymous answers from our student form, for people who let us quote them. They are never mixed with published stories. */
export type StorySearch = { byMeaning: boolean; stories: FoundStory[]; formStories: FormStory[] };
let formVectors: Promise<number[][]> | undefined; // fixed texts, so one server instance turns them into vectors once

const withCompany = `${storyColumns},companies(name,is_fictional)`;
function found(row: Record<string, unknown>): FoundStory {
  const company = z.object({ name: z.string(), is_fictional: z.boolean() }).parse(row.companies);
  return { ...parseStory(row), companyName: company.name, isFictional: company.is_fictional };
}

/** The published fields only, as one short text. Same content readers already see. */
export function storyText(story: FoundStory): string {
  return [
    `${story.kind === "work" ? "Worked" : "Applied"} at ${story.companyName}: ${story.field} ${story.engagement}, ${story.year}.`,
    story.applicationRoute && `Applied through: ${story.applicationRoute}.`,
    story.stages.length && `Steps: ${story.stages.join(", ")}.`,
    story.assessmentFormat && `Test: ${story.assessmentFormat}.`,
    story.themes.length && `Asked about: ${story.themes.join(", ")}.`,
    story.advice && `Advice: ${story.advice}`,
  ].filter(Boolean).join(" ");
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** A question that names a company gets that company's answers and nothing else. */
const named = (question: string) => formStories.filter((s) => s.companyId && plain(s.where).replace(/\(.*/, "").split(/[\s/]+/).some((word) => word.length > 2 && plain(question).split(/[^a-z0-9]+/).includes(word)));

async function closestStories(question: string): Promise<{ ids: string[]; form: FormStory[] } | null> {
  const model = createEmbedderFromEnv();
  if (!model) return null;
  const admin = importClient(), settings = { maxRetries: 1, abortSignal: AbortSignal.timeout(10_000) };
  const for_model = "text-embedding-3-small";
  // New stories get their vector here, so publishing never waits for the AI and a missed one heals itself.
  const missing = await admin.rpc("stories_without_vector", { for_model });
  databaseFailure(missing.error);
  const ids = z.array(z.string()).parse(missing.data ?? []);
  if (ids.length) {
    const { data, error } = await admin.from("story_versions").select(withCompany).in("id", ids).eq("status", "approved").eq("told_by", "me");
    databaseFailure(error);
    const stories = ((data ?? []) as unknown as Record<string, unknown>[]).map(found);
    if (stories.length) {
      const { embeddings } = await embedMany({ model, values: stories.map(storyText), ...settings });
      const saved = await admin.from("story_vectors").upsert(stories.map((story, i) => ({ version_id: story.id, model: for_model, embedding: JSON.stringify(embeddings[i]) })));
      databaseFailure(saved.error);
    }
  }
  const { embedding } = await embed({ model, value: question, ...settings });
  const { data, error } = await admin.rpc("closest_stories", { question: JSON.stringify(embedding), for_model, how_many: FOUND });
  databaseFailure(error);
  formVectors ??= embedMany({ model, values: formStories.map(formStoryText), ...settings }).then((r) => r.embeddings);
  const vectors = await formVectors.catch((failure: unknown) => { formVectors = undefined; throw failure; });
  const form = formStories.map((story, i) => ({ story, near: cosineSimilarity(vectors[i], embedding) })).toSorted((a, b) => b.near - a.near).map(({ story }) => story);
  return { ids: z.array(z.string()).parse(data ?? []), form };
}

/** Without the AI service, the newest approved stories come back instead, and `byMeaning` says so (ARCH-25). */
export async function searchStories(viewer: Viewer, rawQuestion: string): Promise<StorySearch> {
  const question = Question.safeParse(rawQuestion);
  if (!question.success) throw new AppError("invalid", "Ask a question of 3 to 300 characters.");
  const { client } = await requireIdentitySession(viewer);
  const closest = await closestStories(question.data).catch((error: unknown) => { logAiFailure("story-search", error); return null; });
  const ids = closest?.ids ?? null, about = named(question.data);
  const approved = client.from("story_versions").select(withCompany).eq("status", "approved").eq("told_by", "me"); // the AI answers from first-hand stories only
  const { data, error } = await (ids ? approved.in("id", ids) : approved.order("year", { ascending: false }).order("id").limit(FOUND));
  databaseFailure(error);
  const stories = ((data ?? []) as unknown as Record<string, unknown>[]).map(found);
  return { byMeaning: ids !== null, stories: ids ? stories.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : stories,
    formStories: (about.length ? about : closest?.form ?? formStories).slice(0, FOUND) };
}
