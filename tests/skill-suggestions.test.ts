// M3: suggestions arrive with or without AI, and never replace what the student decided (ARCH-25, ARCH-34, ARCH-74).
import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV3 } from "ai/test";
import { viewer } from "@/fixtures/demo";
import { AppError } from "@/lib/contracts";
import { createModelFromEnv } from "@/lib/model";
import { takeAiTurn } from "@/services/ai-limits";
import { addSkillsByHand, confirmAllSuggestions, saveProjectSkills, skillBoard, suggestSkills } from "@/services/evidence";
import { importClient } from "@/services/identity/admin";
import { requireIdentitySession } from "@/services/identity/session";
import { readRepositoryEvidence } from "@/sources/github";

vi.mock("@/lib/model", () => ({ createModelFromEnv: vi.fn() }));
vi.mock("@/lib/ai-failure", () => ({ logAiFailure: vi.fn() }));
vi.mock("@/services/ai-limits", () => ({ takeAiTurn: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));
vi.mock("@/services/identity/session", async (original) => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/sources/github", () => ({ readRepositoryEvidence: vi.fn() }));

type Row = Record<string, unknown>;
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [trans, repo, solo] = [id(1), id(2), id(3)];
let tables: Record<string, Row[]>;
let next = 50;
// Enough of the database client to keep rows, filters and "ignore duplicates" honest.
const from = (table: string) => {
  let rows = tables[table]; let change: Row | null = null;
  const query = {
    select: () => query, order: () => query,
    eq: (key: string, value: unknown) => { rows = rows.filter((row) => row[key] === value); return query; },
    in: (key: string, values: unknown[]) => { rows = rows.filter((row) => values.includes(row[key])); return query; },
    update: (values: Row) => { change = values; return query; },
    upsert: (input: Row | Row[]) => {
      const keys = table === "evidence" ? ["project_id", "skill", "source_ref"] : ["user_id", "source", "external_id"];
      const added = [input].flat().filter((row) => !tables[table].some((old) => keys.every((key) => old[key] === row[key]))).map((row) => ({ url: null, same_as: null, ...row, id: id(next++) }));
      tables[table].push(...added);
      rows = table === "evidence" ? added : tables[table].filter((old) => [input].flat().some((row) => keys.every((key) => old[key] === row[key])));
      return query;
    },
    maybeSingle: async () => ({ data: rows[0] ?? null, error: null }), single: async () => ({ data: rows[0], error: null }),
    then: (done: (value: unknown) => unknown) => { if (change) for (const row of rows) Object.assign(row, change); return Promise.resolve({ data: rows, error: null }).then(done); },
  };
  return query;
};
const project = (projectId: string, source: string, name: string, same_as: string | null = null) =>
  ({ id: projectId, user_id: viewer.userId, source, external_id: name, name, url: source === "github" ? `https://github.com/team/${name}` : null, same_as });
const evidenceRow = (projectId: string, skill: string, status: string): Row => ({ id: id(next++), user_id: viewer.userId, project_id: projectId, skill, status, claim: "Fictional", source_ref: "old.ts" });
const states = async (projectId: string) => Object.fromEntries((await skillBoard(viewer)).find((card) => card.id === projectId)!.chips.map((chip) => [chip.skill, chip.state]));
const answer = (proposals: unknown) => new MockLanguageModelV3({ doGenerate: async () => ({
  content: [{ type: "text", text: JSON.stringify({ proposals }) }], finishReason: { unified: "stop", raw: "stop" }, warnings: [],
  usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } } }) } as never);

beforeEach(() => {
  vi.clearAllMocks();
  tables = { evidence: [], projects: [project(trans, "42", "ft_transcendence"), project(repo, "github", "repa", trans), project(solo, "github", "solo")] };
  vi.mocked(requireIdentitySession).mockResolvedValue({ client: { from }, user: { id: viewer.userId } } as never);
  vi.mocked(importClient).mockReturnValue({ from } as never);
  vi.mocked(createModelFromEnv).mockReturnValue(null); vi.mocked(takeAiTurn).mockResolvedValue(true);
  vi.mocked(readRepositoryEvidence).mockResolvedValue({ files: ["app.ts"], excerpt: "app.ts:\nx", paths: ["app.ts", "db/schema.sql"], texts: { "app.ts": "x" } });
});

test("without AI, the files still suggest skills and nothing counts yet", async () => {
  const result = await suggestSkills(viewer, [repo]);
  expect(result).toMatchObject({ usedAi: false, unread: [] });
  expect(result.added.map((row) => [row.skill, row.status])).toEqual([["typescript", "proposed"], ["sql", "proposed"]]);
  expect(takeAiTurn).not.toHaveBeenCalled();
});

test("several repositories use one AI turn, and each skill goes to its own project", async () => {
  const model = answer([
    { skill: "auth", claim: "Has a login route", sourceFile: "1-repa/app.ts" }, { skill: "react", claim: "Renders the page", sourceFile: "2-solo/app.ts" },
    { skill: "docker", claim: "Invented", sourceFile: "2-solo/made-up.ts" }]);
  vi.mocked(createModelFromEnv).mockReturnValue(model);
  expect((await suggestSkills(viewer, [repo, solo])).usedAi).toBe(true);
  expect(takeAiTurn).toHaveBeenCalledTimes(1);
  expect(tables.evidence.find((row) => row.skill === "auth")).toMatchObject({ project_id: repo, source_ref: "app.ts" });
  expect(tables.evidence.find((row) => row.skill === "react")).toMatchObject({ project_id: solo });
  expect(tables.evidence.some((row) => row.skill === "docker")).toBe(false);
});

test("a failing AI or a used-up day keeps the file suggestions", async () => {
  vi.mocked(createModelFromEnv).mockReturnValue(new MockLanguageModelV3({ doGenerate: async () => { throw new Error("offline"); } }));
  expect((await suggestSkills(viewer, [repo])).added).toHaveLength(2);
  tables.evidence = []; vi.mocked(takeAiTurn).mockResolvedValue(false);
  expect(await suggestSkills(viewer, [repo])).toMatchObject({ usedAi: false, added: [{ skill: "typescript" }, { skill: "sql" }] });
});

test("one unreadable repository doesn't lose the others", async () => {
  vi.mocked(readRepositoryEvidence).mockRejectedValueOnce(new AppError("provider-unavailable", "busy"));
  const result = await suggestSkills(viewer, [repo, solo]);
  expect(result.unread).toEqual([repo]);
  expect(result.added.every((row) => row.projectId === solo)).toBe(true);
});

test("reading a repository again never brings back a decided skill", async () => {
  tables.evidence.push(evidenceRow(trans, "sql", "rejected"), evidenceRow(repo, "typescript", "confirmed"));
  expect((await suggestSkills(viewer, [repo])).added).toEqual([]);
});

test("saving a project confirms the ticked skills and rejects the suggestions left out", async () => {
  tables.evidence.push(evidenceRow(repo, "sql", "proposed"), evidenceRow(repo, "react", "proposed"));
  await saveProjectSkills(viewer, trans, ["sql", "http", "auth"]);
  expect(await states(trans)).toMatchObject({ sql: "confirmed", http: "confirmed", auth: "confirmed", react: "rejected", docker: "rejected", containers: "rejected" });
  await saveProjectSkills(viewer, trans, ["docker"]);
  expect(await states(trans)).toMatchObject({ docker: "confirmed", sql: "rejected", http: "rejected" });
});

test("saving refuses unknown skills, foreign projects and a linked repository's own id", async () => {
  await expect(saveProjectSkills(viewer, trans, ["telepathy"])).rejects.toMatchObject({ code: "invalid" });
  for (const other of [id(99), repo]) await expect(saveProjectSkills(viewer, other, ["sql"])).rejects.toMatchObject({ code: "not-found" });
  expect(tables.evidence).toEqual([]);
});

test("confirm all takes every suggestion, and leaves rejected and optional skills alone", async () => {
  tables.evidence.push(evidenceRow(repo, "sql", "proposed"), evidenceRow(trans, "docker", "rejected"));
  expect(await confirmAllSuggestions(viewer)).toBe(3); // sql, http, containers
  expect(await states(trans)).toMatchObject({ sql: "confirmed", http: "confirmed", containers: "confirmed", docker: "rejected", typescript: "optional" });
  expect(await confirmAllSuggestions(viewer)).toBe(0);
});

test("skills learned elsewhere need no project and add up", async () => {
  await addSkillsByHand(viewer, null, ["linux"]); await addSkillsByHand(viewer, null, ["react"]);
  const card = (await skillBoard(viewer)).find((c) => c.name === "Learned elsewhere")!;
  expect(card.chips.map((chip) => [chip.skill, chip.state])).toEqual([["linux", "confirmed"], ["react", "confirmed"]]);
  await expect(addSkillsByHand(viewer, null, [])).rejects.toMatchObject({ code: "invalid" });
});
