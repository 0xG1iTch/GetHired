// Owner: Aymane. UX-90 to UX-92: who can be asked about a company, the questions and answers, and what refused applicants missed.
// The database decides who may do and read what: supabase/migrations/20261224170000_people_and_questions.sql.
// For pages only. Never import this from agent/ or an admin tool: students' words here go to no AI.
import { z } from "zod";
import { AppError, Engagement, Field, type Viewer } from "@/lib/contracts";
import { type MyQuestion, QuestionInput, questionRefusals } from "@/lib/questions";
import { reportReasons } from "@/lib/story";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const gone = "This text isn't available any more.";
async function call(viewer: Viewer, name: string, args: Record<string, unknown>, refusals: Record<string, string>) {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc(name, args);
  if (error && Object.hasOwn(refusals, error.code)) throw new AppError(error.code === "42501" ? "not-found" : "invalid", refusals[error.code]);
  databaseFailure(error);
  return data;
}
const postId = (id: unknown) => { const parsed = z.uuid().safeParse(id); if (!parsed.success) throw new AppError("not-found", gone); return parsed.data; };

const Person = z.object({ login: z.string(), field: Field, engagement: Engagement });
export type CompanyPerson = { login: string; work: Pick<z.infer<typeof Person>, "field" | "engagement">[] };
/** Students who worked there, said "ask me" and have an open profile: one entry each. */
export async function companyPeople(viewer: Viewer, company: string): Promise<CompanyPerson[]> {
  const people = new Map<string, CompanyPerson>();
  for (const { login, ...work } of z.array(Person).parse((await call(viewer, "company_people", { company }, {})) ?? [])) {
    if (!people.has(login)) people.set(login, { login, work: [] });
    people.get(login)!.work.push(work);
  }
  return [...people.values()];
}

const Post = z.object({ id: z.uuid(), question_id: z.uuid().nullable(), body: z.string(), login: z.string().nullable(), has_profile: z.boolean() });
export type Answer = { id: string; body: string; login: string | null; hasProfile: boolean };
export type Question = { id: string; body: string; answers: Answer[] };
/** Published questions with their published answers, newest first, and the reader's own texts whatever their state. */
export async function companyQuestions(viewer: Viewer, company: string): Promise<{ questions: Question[]; mine: MyQuestion[] }> {
  const { client, user } = await requireIdentitySession(viewer);
  const [board, own] = await Promise.all([call(viewer, "company_board", { company }, {}),
    client.from("company_questions").select("id,questionId:question_id,body,status,refusal").eq("company_id", company).eq("user_id", user.id).neq("status", "withdrawn").order("created_at", { ascending: false })]);
  databaseFailure(own.error);
  const posts = z.array(Post).parse(board ?? []);
  return { mine: (own.data ?? []) as MyQuestion[], questions: posts.filter((p) => !p.question_id).map(({ id, body }) => ({ id, body,
    answers: posts.filter((p) => p.question_id === id).map((p) => ({ id: p.id, body: p.body, login: p.login, hasProfile: p.has_profile })) })) };
}

/** Sends a question, or an answer from someone who was there, to a reviewer. */
export async function sendQuestion(viewer: Viewer, input: unknown) {
  const parsed = QuestionInput.safeParse(input);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0].message);
  const q = parsed.data, answer = q.kind === "answer";
  await call(viewer, "send_question", { company: q.companyId, content: q.text, answers: answer ? q.questionId : null, with_login: answer && q.showLogin }, {
    "42501": answer ? "This question isn't open to your answer any more. Only students with this company in their own experiences can answer." : "Questions open once a reviewer has checked this company.",
    RL001: "You can send 5 questions and answers a day. Try again tomorrow.", "23505": "You already answered this question. Withdraw that answer to write another.",
    "23514": "Remove links, emails, @names and phone numbers, and keep it short." });
}
export const withdrawQuestion = (viewer: Viewer, id: unknown) => call(viewer, "withdraw_question", { post: postId(id) }, {});
export async function reportQuestion(viewer: Viewer, id: unknown, why: unknown) {
  const reason = z.enum(reportReasons).safeParse(why);
  if (!reason.success) throw new AppError("invalid", "Choose a reason.");
  await call(viewer, "report_question", { post: postId(id), why: reason.data }, { "42501": gone, "23505": "You already reported this, and a reviewer kept it.", RL001: "You can report 5 texts a day. Try again tomorrow." });
}

export type QuestionToReview = { id: string; company_name: string; answer_to: string | null; body: string; shows_login: boolean; reported: boolean; reasons: string[]; is_mine: boolean };
export const listQuestionsToReview = async (viewer: Viewer) => ((await call(viewer, "questions_to_review", {}, {})) ?? []) as QuestionToReview[];
/** Publishes one text, or sends it back with a reason only its author reads. */
export async function reviewQuestion(viewer: Viewer, id: unknown, refusal: unknown = null) {
  const reason = z.enum(questionRefusals).nullable().safeParse(refusal);
  if (!reason.success) throw new AppError("invalid", "Choose a reason.");
  await call(viewer, "review_question", { post: postId(id), approve: !reason.data, reason: reason.data }, { "42501": gone });
}

/** Skills hired students share and refused applicants did not show. Names only, and nothing unless 3 people are on each side (ARCH-52). */
export const missedSkills = async (viewer: Viewer, company: string) => (((await call(viewer, "missed_skills", { company }, {})) ?? []) as { skill: string }[]).map((row) => row.skill);
