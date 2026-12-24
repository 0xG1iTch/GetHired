// UX-93: what is invented says so, stays at invented companies, and goes away with one switch.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { AskStudents } from "@/components/companies/ask-students";
import { StudentCard } from "@/components/profile/student-card";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { companies, demoPeople } from "@/fixtures/demo";
import { demoQuestions, demoSkills, demoStories, demoStudents } from "@/fixtures/demo-students";
import { hasContact } from "@/lib/story";
import { allDemoStories, demoAt, demoStudent } from "@/services/demo";

const state = vi.hoisted(() => ({ demo: true }));
vi.mock("server-only", () => ({}));
vi.mock("@/services/settings", () => ({ readSettings: async () => ({ ai: true, offerCheck: true, notice: "", demo: state.demo }) }));
vi.mock("@/app/(app)/companies/question-actions", () => ({ sendQuestionAction: vi.fn(), withdrawQuestionAction: vi.fn(), reportQuestionAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/" }));
const viewer = { userId: "00000000-0000-4000-8000-000000000001", isReviewer: false, has42: false };
beforeEach(() => { state.demo = true; });

test("demo students exist only at fictional companies, and none can be a real 42 login", () => {
  const fictional = new Set(companies.filter((c) => c.isFictional).map((c) => c.id)), logins = new Set(demoStudents.map((s) => s.profile.login));
  for (const at of [...demoStories.map((s) => s.companyId), ...demoStudents.map((s) => s.at), ...demoQuestions.map((q) => q.at), ...Object.keys(demoSkills)]) expect(fictional).toContain(at);
  for (const login of logins) expect(login).toMatch(/^[a-z]+\.[a-z]$/);
  for (const by of [...demoStories.map((s) => s.login), ...demoQuestions.flatMap((q) => q.answers.map((a) => a.by))]) if (by) expect(logins).toContain(by);
  for (const text of [...demoStories.map((s) => s.advice ?? ""), ...demoQuestions.flatMap((q) => [q.body, ...q.answers.map((a) => a.body)])]) expect(hasContact(text)).toBe(false);
  for (const at of Object.keys(demoSkills)) expect(Math.max(...Object.entries(demoPeople).filter(([key]) => key.startsWith(`${at}/`)).map(([, n]) => n))).toBeGreaterThanOrEqual(3);
});

test("the switch takes all of it away", async () => {
  expect((await allDemoStories(viewer)).stories).toHaveLength(demoStories.length);
  expect((await demoAt(viewer, "atlas-labs"))?.people.map((p) => p.login)).toEqual(["sara.b", "omar.t"]);
  expect((await demoStudent(viewer, "sara.b"))?.open).toBe(true);
  state.demo = false;
  expect((await allDemoStories(viewer)).stories).toEqual([]);
  expect(await demoAt(viewer, "atlas-labs")).toBeNull();
  expect(await demoStudent(viewer, "sara.b")).toBeNull();
});

test("each demo part carries the mark, and has nothing to send or report", async () => {
  const demo = (await demoAt(viewer, "atlas-labs"))!;
  const ask = renderToStaticMarkup(<AskStudents companyId="atlas-labs" company="Atlas Labs" people={demo.people} board={demo.board} wasHere={false} demo />);
  const told = renderToStaticMarkup(<OthersEncountered companyId="atlas-labs" stories={demo.stories} authors={demo.authors} isFictional />);
  const card = renderToStaticMarkup(<StudentCard profile={demoStudents[0].profile} demo />);
  for (const html of [ask, told, card]) { expect(html).toContain("demo-mark"); expect(html).not.toMatch(/<form|Report this/); }
  expect(ask).toContain("sara.b"); expect(card).toContain("made up");
});
