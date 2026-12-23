// RAG over student stories: find the approved ones closest in meaning to a question, for the agent to answer from.
// Vectors only choose the stories. The text is then read with the student's own session, so RLS decides again.
import { embed, embedMany } from "ai";
import { z } from "zod";
import { AppError, type PublicStory, type Viewer } from "@/lib/contracts";
import { logAiFailure } from "@/lib/ai-failure";
import { createEmbedderFromEnv } from "@/lib/model";
import { parseStory, storyColumns } from "./community";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const FOUND = 5;
const Question = z.string().trim().min(3).max(300);
export type FoundStory = PublicStory & { companyName: string; isFictional: boolean };
export type StorySearch = { byMeaning: boolean; stories: FoundStory[] };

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

async function closestStories(question: string): Promise<string[] | null> {
  const model = createEmbedderFromEnv();
  if (!model) return null;
  const admin = importClient(), settings = { maxRetries: 1, abortSignal: AbortSignal.timeout(10_000) };
  const for_model = "text-embedding-3-small";
  // New stories get their vector here, so publishing never waits for the AI and a missed one heals itself.
  const missing = await admin.rpc("stories_without_vector", { for_model });
  databaseFailure(missing.error);
  const ids = z.array(z.string()).parse(missing.data ?? []);
  if (ids.length) {
    const { data, error } = await admin.from("story_versions").select(withCompany).in("id", ids).eq("status", "approved");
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
  return z.array(z.string()).parse(data ?? []);
}

/** Without the AI service, the newest approved stories come back instead, and `byMeaning` says so (ARCH-25). */
export async function searchStories(viewer: Viewer, rawQuestion: string): Promise<StorySearch> {
  const question = Question.safeParse(rawQuestion);
  if (!question.success) throw new AppError("invalid", "Ask a question of 3 to 300 characters.");
  const { client } = await requireIdentitySession(viewer);
  const ids = await closestStories(question.data).catch((error: unknown) => { logAiFailure("story-search", error); return null; });
  const approved = client.from("story_versions").select(withCompany).eq("status", "approved");
  const { data, error } = await (ids ? approved.in("id", ids) : approved.order("year", { ascending: false }).order("id").limit(FOUND));
  databaseFailure(error);
  const stories = ((data ?? []) as unknown as Record<string, unknown>[]).map(found);
  return { byMeaning: ids !== null, stories: ids ? stories.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : stories };
}
