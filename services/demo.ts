// UX-93: the demo students, stories and questions, only while the `demo` switch is on. The database hides the demo companies and offers with the same switch.
// Pages only: these texts never reach the AI, a count or the ranking.
import type { Viewer } from "@/lib/contracts";
import { companies } from "@/fixtures/demo";
import { demoQuestions, demoSkills, demoStories, demoStudents } from "@/fixtures/demo-students";
import type { CompanyPerson, Question } from "./questions";
import { readSettings } from "./settings";
import type { Author } from "./stories";

const on = async (viewer: Viewer) => (await readSettings(viewer)).demo;
const names = new Map(companies.map((c) => [c.id, c.name]));
const authors: Map<string, Author> = new Map(demoStories.flatMap((s) => s.login ? [[s.id, { login: s.login, hasProfile: true }]] : []));

export const allDemoStories = async (viewer: Viewer) => ({ authors, stories: await on(viewer) ? demoStories.map((s) => ({ ...s, companyName: names.get(s.companyId)! })) : [] });
export const demoStudent = async (viewer: Viewer, login: string) => await on(viewer) ? demoStudents.find((s) => s.profile.login === login)?.profile ?? null : null;

/** What demo students shared at one fictional company, in the shapes its page already reads. */
export async function demoAt(viewer: Viewer, companyId: string) {
  if (!await on(viewer)) return null;
  const people: CompanyPerson[] = demoStudents.filter((s) => s.at === companyId).map(({ profile, field, engagement }) => ({ login: profile.login, work: [{ field, engagement }] }));
  const questions: Question[] = demoQuestions.filter((q) => q.at === companyId).map((q, i) => ({ id: `demo-${i}`, body: q.body, answers: q.answers.map((a, j) => ({ id: `demo-${i}-${j}`, body: a.body, login: a.by, hasProfile: !!a.by })) }));
  return { authors, people, board: { questions, mine: [] }, stories: demoStories.filter((s) => s.companyId === companyId), ...(demoSkills[companyId] ?? { hired: [], missed: [], history: null }) };
}
