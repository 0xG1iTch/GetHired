import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { createCareerAgent } from "@/agent/career-agent";
import { createReadTools, AGENT_MAX_STEPS } from "@/agent/tools";
import { modelMatch, modelPractice, validatedContext, resolveJobReference, modelCompany } from "@/services/agent-reads";
import { matching } from "@/services/matching";
import { sourcePolicies } from "@/services/jobs";
import { community } from "@/services/community";
import { identity } from "@/services/identity";
import { viewer, matches } from "@/fixtures/demo";
import { SourcePolicy } from "@/lib/contracts";
import { agentEvaluations } from "@/fixtures/agent-evals";
vi.mock("@/services/jobs", () => ({ sourcePolicies: vi.fn() }));
const policy = SourcePolicy.parse({ id: "demo-catalogue", name: "Fictional", scope: "morocco", allow: { retrieve: true, store: true, display: true, rank: true, sendToModel: true }, permissionRef: "fixture", attribution: "fictional", reviewedOn: "2026-12-23", retentionDays: null, isFictional: true });
const context = { selected: null, visibleJobIds: ["cedar-api", "atlas-backend"] };
beforeEach(() => {
  vi.mocked(sourcePolicies).mockResolvedValue([policy]);
  vi.spyOn(identity, "getViewer").mockResolvedValue(viewer);
  vi.spyOn(matching, "findOpenings").mockResolvedValue(matches);
  vi.spyOn(matching, "explainMatch").mockImplementation(async (_v, id) => { const match = matches.find(m => m.job.id === id); if (!match) throw new Error("Unavailable"); return match; });
});
test("M5 exposes exactly eight read tools, and invalid arguments never reach services", async () => {
  const tools = createReadTools(viewer, context);
  expect(Object.keys(tools).sort()).toEqual(["careerRoles", "explainMatch", "findOpenings", "getCompany", "getExperiences", "getProfileEvidence", "searchStories", "suggestPaths", "suggestPractice"]);
  await expect(tools.findOpenings.execute!({ scope: "mars" } as never, { toolCallId: "t", messages: [], context: {} })).rejects.toThrow();
  expect(matching.findOpenings).not.toHaveBeenCalled();
});
test("M5 resolves ordinals against visible order and rechecks stale or foreign context", async () => {
  expect(resolveJobReference({ ordinal: 2 }, context)).toBe("atlas-backend");
  expect(() => resolveJobReference({ ordinal: 3 }, context)).toThrow();
  expect(() => resolveJobReference({ ordinal: 1, jobId: "atlas-backend" }, context)).toThrow();
  await expect(validatedContext(viewer, { selected: null, visibleJobIds: ["private-job"] })).rejects.toMatchObject({ code: "not-found" });
  await expect(validatedContext(viewer, { selected: null, visibleJobIds: ["atlas-backend", "atlas-backend"] })).rejects.toMatchObject({ code: "invalid" });
});
test("M5 denied model permission returns exactly ID and fit", async () => {
  vi.mocked(sourcePolicies).mockResolvedValue([{ ...policy, allow: { ...policy.allow, sendToModel: false } }]);
  expect(await modelMatch(viewer, matches[0])).toEqual({ jobId: "atlas-backend", fit: 82.9 });
  expect(await modelPractice(viewer, { ordinal: 2 }, context)).toEqual({ jobId: "atlas-backend", fit: 82.9 });
});
test("M5 strips hidden counts even if an upstream service accidentally attaches them", async () => {
  const match = { ...matches[1], placement: { ...matches[1].placement, visible: false as const, count: 2 } };
  const result = await modelMatch(viewer, match);
  expect(result.placement).toEqual({ visible: false, companyId: "cedar-tech", field: "backend" });
});
test("M5 withdrawn story citation falls back to the listing", async () => {
  vi.spyOn(community, "getExperiences").mockResolvedValueOnce([]);
  const result = await modelPractice(viewer, { jobId: "atlas-backend" }, context);
  expect("sources" in result ? result.sources : []).toEqual([{ kind: "job", id: "atlas-backend", href: "/opportunities/atlas-backend" }]);
});
test("M5 refuses a forged viewer even for public company tools", async () => {
  await expect(modelCompany({ ...viewer, userId: "22222222-2222-4222-8222-222222222222" }, "atlas-labs")).rejects.toMatchObject({ code: "forbidden" });
});
test("M5 actual SDK loop stops at eight repeated tool calls", async () => {
  const model = new MockLanguageModelV4({ doGenerate: async () => ({
    content: [{ type: "tool-call", toolCallId: crypto.randomUUID(), toolName: "findOpenings", input: "{}" }],
    finishReason: { unified: "tool-calls", raw: undefined },
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 1, text: 1, reasoning: undefined } }, warnings: [],
  }) });
  const result = await createCareerAgent({ model, viewer, context }).generate({ prompt: "Keep finding openings forever" });
  expect(result.steps).toHaveLength(AGENT_MAX_STEPS); expect(model.doGenerateCalls).toHaveLength(8);
});
test("M6 evaluation inventory contains 20 prompts and three hidden-instruction cases", () => {
  expect(agentEvaluations).toHaveLength(20);
  expect(agentEvaluations.filter(s => "injection" in s)).toHaveLength(3);
});
