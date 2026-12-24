// UX-91: a question about a company, or an answer to one. Shared by the form (browser) and services/questions.ts (server).
import { z } from "zod";
import { hasContact, refusalReasons } from "./story";

export const questionLength = { question: 300, answer: 800 } as const; // the same limits as the database
export const questionRefusals = [refusalReasons[0], refusalReasons[1], "It isn't about this company", "It is hard to understand"] as const;
const text = (max: number) => z.string().trim().min(10, "Write at least 10 characters.").max(max, `Keep it under ${max} characters.`)
  .refine((v) => !hasContact(v), "Remove links, emails, @names and phone numbers.");
export const QuestionInput = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("question"), companyId: z.string().min(1).max(100), text: text(questionLength.question) }),
  z.strictObject({ kind: z.literal("answer"), companyId: z.string().min(1).max(100), questionId: z.uuid(), text: text(questionLength.answer), showLogin: z.boolean() }),
]);

export type MyQuestion = { id: string; questionId: string | null; body: string; status: "submitted" | "approved" | "reported" | "refused"; refusal: string | null };
/** What the author reads about their own text. */
export const questionLabel = ({ status, refusal }: MyQuestion) => ({
  submitted: "Waiting for review. Only you and reviewers can read it.", approved: "Published.", reported: "Hidden after a report, until a reviewer checks it.",
  refused: `Not published${refusal ? `: "${refusal}"` : ""}. You can write it again.`,
})[status];
