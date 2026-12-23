// Y6: every suggestion cites the listing or an approved story, and the template answers when the model can't.
import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { evidence as rows, matches, stories, viewer } from "@/fixtures/demo";
import catalogue from "@/fixtures/jobs.json";
import { Practice, SourcePolicy } from "@/lib/contracts";
import { createModelFromEnv } from "@/lib/model";
import { takeAiTurn } from "@/services/ai-limits";
import { community } from "@/services/community";
import { evidence } from "@/services/evidence";
import { sourcePolicies } from "@/services/jobs";
import { matching } from "@/services/matching";
import { personalPractice } from "@/services/practice";

vi.mock("@/lib/model", () => ({ createModelFromEnv: vi.fn() }));
vi.mock("@/services/ai-limits", () => ({ takeAiTurn: vi.fn() }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: vi.fn() }));

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const good = { action: "Write three SQL joins on your Inception database.", why: "The listing asks for SQL.", stories: ["story-1"] };
function answer(output: unknown) {
  const model = new MockLanguageModelV4({ doGenerate: async () => ({
    content: [{ type: "text", text: JSON.stringify(output) }], finishReason: { unified: "stop", raw: "stop" }, usage, warnings: [],
  }) });
  vi.mocked(createModelFromEnv).mockReturnValue(model);
  return model;
}
const policy = SourcePolicy.parse(catalogue.sources[0]);
beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(takeAiTurn).mockReset().mockResolvedValue(true);
  vi.mocked(createModelFromEnv).mockReset();
  vi.mocked(sourcePolicies).mockReset().mockResolvedValue([{ ...policy, id: "demo-catalogue" }]);
  vi.spyOn(matching, "explainMatch").mockImplementation(async (_v, id) => matches.find((m) => m.job.id === id)!);
  vi.spyOn(evidence, "listEvidence").mockResolvedValue(rows);
  vi.spyOn(community, "getExperiences").mockImplementation(async (_v, companyId) => stories.filter((s) => s.companyId === companyId));
});

test("Y6 the AI suggestion cites the listing and the approved story it used", async () => {
  const model = answer(good);
  const result = await personalPractice(viewer, "atlas-backend");
  expect(result).toMatchObject({ ai: true, basedOn: ["story-atlas"], practice: { action: good.action, sources: [{ kind: "job", id: "atlas-backend" }, { kind: "story", id: "story-atlas" }] } });
  expect(takeAiTurn).toHaveBeenCalledExactlyOnceWith(viewer, "question");
  const sent = JSON.stringify(model.doGenerateCalls[0].prompt);
  expect(sent).toContain("Wrote the HTTP request parser");
  expect(sent).not.toContain("Set up the database container"); // proposed, not confirmed
  expect(sent).not.toContain('count'); // no placement number, visible or not
});
test("Y6 with no story, the listing alone is cited", async () => {
  answer({ ...good, stories: [] });
  const { ai, practice } = await personalPractice(viewer, "cedar-api");
  expect(ai).toBe(true);
  expect(practice.sources).toEqual([{ kind: "job", id: "cedar-api" }]);
});
test("Y6 a story withdrawn while the model writes is never used, cited or not", async () => {
  for (const cited of [["story-1"], []]) {
    answer({ ...good, stories: cited });
    vi.mocked(community.getExperiences).mockResolvedValueOnce(stories).mockResolvedValueOnce([]);
    const result = await personalPractice(viewer, "atlas-backend");
    expect(result.ai).toBe(false);
    expect(result.practice.action).not.toBe(good.action);
  }
});
test("Y6 bad model output becomes the template, which still cites a source", async () => {
  for (const bad of [{ ...good, stories: ["story-9"] }, { ...good, action: "Write to me@mail.org for the answers." }, { ...good, action: "" }, { ...good, why: "x".repeat(401) }, { nothing: true }]) {
    answer(bad);
    const result = await personalPractice(viewer, "atlas-backend");
    expect(result.ai).toBe(false);
    expect(Practice.parse(result.practice).sources.map((s) => s.kind)).toEqual(["job", "story"]);
  }
});
test("Y6 the template answers with the model off, failing or over the limit, without showing the error", async () => {
  const off = await personalPractice(viewer, "atlas-backend");
  expect(off).toMatchObject({ ai: false, note: expect.stringContaining("isn't answering") });
  expect(takeAiTurn).not.toHaveBeenCalled();
  vi.mocked(createModelFromEnv).mockReturnValue(new MockLanguageModelV4({ doGenerate: async () => { throw new Error("sk-private"); } }));
  expect(JSON.stringify(await personalPractice(viewer, "atlas-backend"))).not.toContain("sk-private");
  const model = answer(good);
  vi.mocked(takeAiTurn).mockResolvedValue(false);
  expect(await personalPractice(viewer, "atlas-backend")).toMatchObject({ ai: false, note: expect.stringContaining("used up") });
  expect(model.doGenerateCalls).toHaveLength(0);
});
test("Y6 a source that refuses AI is never sent to the model", async () => {
  const model = answer(good);
  vi.mocked(sourcePolicies).mockResolvedValue([{ ...policy, id: "demo-catalogue", allow: { ...policy.allow, sendToModel: false } }]);
  expect((await personalPractice(viewer, "atlas-backend")).ai).toBe(false);
  expect(model.doGenerateCalls).toHaveLength(0);
  expect(takeAiTurn).not.toHaveBeenCalled();
});
