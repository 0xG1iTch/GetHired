// Y4: choices and checks shared by the story form (browser) and services/stories.ts (server).
import { z } from "zod";

export const storyRoutes = ["Company website", "LinkedIn", "Someone I know", "1337 or 42", "Event or forum", "I contacted them", "Other"] as const;
export const storyStages = ["Online test", "Take-home assignment", "Call with HR", "Technical interview", "Interview with a manager", "Offer"] as const;
export const storyFormats = ["Live coding", "Take-home project", "Online quiz", "Questions about my projects", "Questions on theory", "No technical test"] as const;
export const reportReasons = ["It names or identifies someone", "It shares a confidential question or solution", "It looks false", "Something else"] as const;
export const refusalReasons = ["It names or identifies someone", "It shares a confidential question or solution", "It isn't about this application or job", "It is hard to understand"] as const;

/** Who a story is about. Only the author's own can ever count; readers always see which one it is. */
export const toldBys = ["me", "friend", "heard"] as const;
export type ToldBy = (typeof toldBys)[number];
export const toldText: Record<ToldBy, string> = { me: "First-hand", friend: "About a friend", heard: "Heard from someone" };

// ARCH-58. Names can't be caught by a pattern: the author confirms, then a reviewer reads the text.
export const storyLength = 1200; // the database stops at 1500 for the whole story
const contact = /https?:|www\.|(^|\s)@\w|\w\.(com|ma|fr)\b|\S@\S|(\+|\b0)\d[\d .-]{7,}\d/i;
export const hasContact = (v: string) => contact.test(v);
const text = (max: number) => z.string().trim().min(2).max(max).refine((v) => !hasContact(v), "Remove links, emails, @names and phone numbers.");
export const StoryInput = z.strictObject({
  applicationRoute: z.enum(storyRoutes).nullable(),
  stages: z.array(z.enum(storyStages)).max(storyStages.length),
  themes: z.array(text(60)) // "SQL, sql" is one topic
    .transform((all) => all.filter((t, i) => all.findIndex((other) => other.toLowerCase() === t.toLowerCase()) === i))
    .pipe(z.array(z.string()).max(5)),
  assessmentFormat: z.enum(storyFormats).nullable(),
  advice: text(storyLength).nullable(),
}).refine((s) => s.themes.length > 0 || s.advice, "Write your story first.");

/** What the author reads about their own story. Null when there is nothing yet. */
export function storyLabel(statuses: string[], hasDraft: boolean, refusal: string | null = null, showsLogin = false): string | null {
  const has = (status: string) => statuses.includes(status);
  if (has("approved")) return has("submitted") ? "Story published. Your new version is waiting for review."
    : `Story published, ${showsLogin ? "with your 42 login" : "without your name"}.${refusal ? ` A reviewer sent your last edit back: "${refusal}".` : ""}`;
  if (has("submitted")) return "Story waiting for review. Only you and reviewers can read it.";
  if (has("reported")) return "Story hidden after a report, until a reviewer checks it.";
  if (has("withdrawn")) return `Story not published: ${refusal ? `a reviewer sent it back because "${refusal}"` : "you withdrew it"}. You can edit it and send it again.`;
  return hasDraft ? "Story draft. Only you can read it." : null;
}
