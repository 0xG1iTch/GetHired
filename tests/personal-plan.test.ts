// UX-100: the plan extends one of the student's own projects, and only our skills, counts and links reach the page.
import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { evidence as rows, viewer } from "@/fixtures/demo";
import { createModelFromEnv } from "@/lib/model";
import { roles } from "@/lib/roles";
import { takeAiTurn } from "@/services/ai-limits";
import { careerMap } from "@/services/career-map";
import { evidence, skillBoard } from "@/services/evidence";
import { personalPlan } from "@/services/plan";
import { projectSourceForExtraction } from "@/services/projects";
import { roleStandings } from "@/services/roles";

vi.mock("@/lib/model", () => ({ createModelFromEnv: vi.fn() }));
vi.mock("@/services/ai-limits", () => ({ takeAiTurn: vi.fn() }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: async () => [] }));
vi.mock("@/services/research", () => ({ listResearch: async () => ["First fact", "Second fact"].map((title) => ({ kind: "figure", title, source: "HCP", url: "https://www.hcp.ma/" })) }));
vi.mock("@/services/market", () => ({ recentOffers: async () => [] }));
vi.mock("@/services/career-map", () => ({ careerMap: vi.fn() }));
vi.mock("@/services/projects", () => ({ projectSourceForExtraction: vi.fn() }));
vi.mock("@/services/evidence", () => ({ skillBoard: vi.fn(), evidence: { listEvidence: vi.fn() } }));

const role = roles.find((r) => r.id === "backend")!, mine = rows.find((r) => r.status === "confirmed")!.projectId;
const feature = { title: "Smart search", what: "Users ask in their own words.", why: "It shows real retrieval work.", skills: ["sql", "made-up-skill"], steps: ["Store the texts", "Rank the answers"], proof: "30 questions and how many were right.", trend: 99 };
const good = { position: "Your project already shows an API.", features: [feature, { ...feature, title: "Audit log", trend: 1 }], hard: [{ skill: "sql", why: "The search needs it.", done: "You explain a slow query." }, { skill: "made-up-skill", why: "Nobody knows.", done: "Never." }],
  soft: [{ name: "Writing", why: "Teams read a lot.", practise: "Write the README first." }], weeks: Array.from({ length: 4 }, () => ({ goal: "A working step", tasks: ["Do the first part"] })), say: "I added search and measured [number] right answers." };
function answer(output: unknown) {
  const model = new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: "text", text: JSON.stringify(output) }], finishReason: { unified: "stop", raw: "stop" }, warnings: [],
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } } }) });
  vi.mocked(createModelFromEnv).mockReturnValue(model);
  return model;
}
const ask = (projectId = mine) => personalPlan(viewer, { roleId: role.id, projectId, wish: "", before: ["Old idea"] });
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(takeAiTurn).mockReset().mockResolvedValue(true);
  vi.mocked(evidence.listEvidence).mockResolvedValue(rows);
  vi.mocked(careerMap).mockResolvedValue({ rows, projects: [], standings: roleStandings(rows, []) } as never);
  vi.mocked(skillBoard).mockResolvedValue([{ id: mine, name: "Repa", links: [{ id: "repo", label: "GitHub", url: "https://github.com/a/repa", removable: false }], chips: [], waiting: 0 }]);
  vi.mocked(projectSourceForExtraction).mockReset().mockResolvedValue({ projectName: "Repa", files: ["README.md"], excerpt: "Meals", paths: ["README.md", "api/meals.ts"], texts: { "README.md": "Repa plans meals." } });
});
test("UX-100 the model reads the chosen project, and unknown skills and facts are dropped", async () => {
  const model = answer(good), saved = await ask();
  expect(saved).toMatchObject({ project: "Repa", read: true });
  expect(saved.plan.features.map((f) => [f.skills, f.trend])).toEqual([[["sql"], null], [["sql"], 1]]);
  expect(saved.plan.hard.map((h) => h.skill)).toEqual(["sql"]);
  const sent = JSON.stringify(model.doGenerateCalls[0].prompt);
  for (const part of ["Repa plans meals.", "api/meals.ts", "Old idea"]) expect(sent).toContain(part);
  for (const row of rows.filter((r) => r.status !== "confirmed")) expect(sent).not.toContain(row.claim);
});
test("UX-100 another student's project is refused before any AI use", async () => {
  answer(good);
  await expect(ask("someone-else")).rejects.toMatchObject({ code: "not-found" });
  expect(takeAiTurn).not.toHaveBeenCalled();
});
test("UX-100 a broken answer, contact details or a used up limit never show a plan", async () => {
  for (const bad of [{ ...good, weeks: [] }, { ...good, say: "Write to me@mail.org now." }, { nothing: true }]) { answer(bad); await expect(ask()).rejects.toMatchObject({ code: "model-unavailable" }); }
  answer(good); vi.mocked(takeAiTurn).mockResolvedValue(false);
  await expect(ask()).rejects.toThrow("used up");
});
test("UX-100 a project with no code still gets a plan, from confirmed skills only", async () => {
  answer(good); vi.mocked(projectSourceForExtraction).mockRejectedValue(new Error("private"));
  expect((await ask()).read).toBe(false);
});
