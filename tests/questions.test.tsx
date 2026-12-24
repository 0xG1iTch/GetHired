// UX-90 to UX-92. Who may read or do what is decided in Postgres and tested in supabase/checks/access.sql. This covers the app side. Fictional data.
import { readdirSync, readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { AskStudents } from "@/components/companies/ask-students";
import { People1337 } from "@/components/companies/people";
import { viewer } from "@/fixtures/demo";
import { questionLabel } from "@/lib/questions";
import { setExperienceChoice } from "@/services/experiences";
import { requireIdentitySession } from "@/services/identity/session";
import { companyPeople, companyQuestions, reviewQuestion, sendQuestion } from "@/services/questions";
vi.mock("@/services/identity/session", async (original) => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/app/(app)/companies/question-actions", () => ({ sendQuestionAction: vi.fn(), withdrawQuestionAction: vi.fn(), reportQuestionAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const rpc = vi.fn(), id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
let own: object[] = [];
beforeEach(() => {
  vi.clearAllMocks(); own = [];
  const rows = { select: () => rows, eq: () => rows, neq: () => rows, order: async () => ({ data: own, error: null }) };
  rpc.mockResolvedValue({ data: null, error: null });
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { rpc, from: () => rows } } as never);
});
const question = { kind: "question", companyId: "check", text: "What is the first week like?" };

test("UX-91 contact details and wrong lengths never reach the database, and a question can't carry a login", async () => {
  for (const text of ["Call me on 0612345678 please", "Write to someone@example.com", "Too short", "long ".repeat(70)])
    await expect(sendQuestion(viewer, { ...question, text })).rejects.toMatchObject({ code: "invalid" });
  await expect(sendQuestion(viewer, { ...question, showLogin: true })).rejects.toMatchObject({ code: "invalid" });
  expect(rpc).not.toHaveBeenCalled();
  await sendQuestion(viewer, question);
  expect(rpc).toHaveBeenCalledWith("send_question", { company: "check", content: question.text, answers: null, with_login: false });
});
test("UX-91 each refusal of the database becomes a sentence", async () => {
  for (const [code, words] of [["RL001", "5 questions"], ["42501", "Only students with this company"], ["23505", "already answered"], ["23514", "Remove links"]]) {
    rpc.mockResolvedValueOnce({ data: null, error: { code } });
    await expect(sendQuestion(viewer, { ...question, kind: "answer", questionId: id(1), showLogin: false })).rejects.toThrow(words);
  }
});
test("UX-91 a refusal needs one of our reasons, so an empty one never publishes", async () => {
  await expect(reviewQuestion(viewer, id(1), "")).rejects.toMatchObject({ code: "invalid" });
  expect(rpc).not.toHaveBeenCalled();
  await reviewQuestion(viewer, id(1));
  expect(rpc).toHaveBeenCalledWith("review_question", { post: id(1), approve: true, reason: null });
});
test("UX-90 one entry for each person, with nothing but what they agreed to show", async () => {
  rpc.mockResolvedValue({ data: [{ login: "demo-a", field: "backend", engagement: "internship", year: 2026, user_id: id(9) }, { login: "demo-a", field: "devops", engagement: "job" }], error: null });
  expect(await companyPeople(viewer, "check")).toEqual([{ login: "demo-a", work: [{ field: "backend", engagement: "internship" }, { field: "devops", engagement: "job" }] }]);
});
test("UX-90 a closed profile can't be switched on", async () => {
  const update = vi.fn();
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: () => ({ update, select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }) } } as never);
  await expect(setExperienceChoice(viewer, id(1), "ask", true)).rejects.toMatchObject({ code: "invalid" });
  await expect(setExperienceChoice(viewer, id(1), "aggregate_consent", true)).rejects.toMatchObject({ code: "not-found" });
  expect(update).not.toHaveBeenCalled();
});
test("UX-91 the page shows a login only where its author chose it, lets only people who were there answer, and offers Report on others' texts", async () => {
  own = [{ id: id(1), questionId: null, body: "Mine?", status: "approved", refusal: null }];
  rpc.mockResolvedValue({ data: [{ id: id(1), question_id: null, body: "Mine?", login: null, has_profile: false }, { id: id(2), question_id: id(1), body: "Shown answer", login: "demo-b", has_profile: true },
    { id: id(3), question_id: id(1), body: "Quiet answer", login: null, has_profile: false }], error: null });
  const board = await companyQuestions(viewer, "check");
  const page = (wasHere: boolean) => renderToStaticMarkup(<AskStudents companyId="check" company="Check" people={[]} board={board} wasHere={wasHere} />);
  expect(page(false)).toContain('href="/people/demo-b"');
  expect(page(false)).toContain("A student who worked or applied here");
  expect(page(false).match(/Report this/g)).toHaveLength(2);
  expect(page(false)).not.toContain("Answer it");
  expect(page(true)).toContain("Answer it");
});
test("UX-91 the author reads what happened to their text", () => {
  expect(questionLabel({ id: "", questionId: null, body: "", status: "refused", refusal: "It is hard to understand" })).toContain("It is hard to understand");
});
test("UX-92 nothing new shows without data, and with it the limits are said", () => {
  const page = (missed: { skill: string; mine: boolean }[]) => renderToStaticMarkup(<People1337 company="Check" isFictional={false} placements={[]} stories={0} href="#stories" missed={missed} />);
  expect(page([])).not.toContain("refused");
  expect(page([{ skill: "docker", mine: false }])).toMatch(/Docker.*to learn.*prove why anyone was refused.*not your chance of being hired/);
});
test("UX-91 students' questions reach no AI: neither the agent nor the admin tools can load them", () => {
  const files = [...readdirSync("agent", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => `agent/${f}`), "services/admin.ts", "services/admin-tools.ts", "services/agent-reads.ts"];
  for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/services\/questions|\.\/questions|company_board|company_questions|questions_to_review/);
});
