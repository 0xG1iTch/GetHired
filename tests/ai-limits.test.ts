// The chat keeps working when the daily limit is reached or the model fails (ARCH-25, ARCH-74, ARCH-E15).
import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import { POST } from "@/app/api/chat/route";
import { matches, viewer } from "@/fixtures/demo";
import catalogue from "@/fixtures/jobs.json";
import { SourcePolicy } from "@/lib/contracts";
import { createModelFromEnv } from "@/lib/model";
import { takeAiTurn } from "@/services/ai-limits";
import { identity } from "@/services/identity";
import { sourcePolicies } from "@/services/jobs";
import { matching } from "@/services/matching";

vi.mock("@/lib/model", () => ({ createModelFromEnv: vi.fn() }));
vi.mock("@/services/ai-limits", () => ({ takeAiTurn: vi.fn() }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: vi.fn() }));

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const answering = () => new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunks: [
  { type: "stream-start", warnings: [] },
  { type: "text-start", id: "1" }, { type: "text-delta", id: "1", delta: "AI answer" }, { type: "text-end", id: "1" },
  { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage },
] }) }) });
const failing = () => new MockLanguageModelV4({ doStream: async () => { throw new Error("insufficient_quota sk-private"); } });

function ask(text: string, extra = {}) {
  return POST(new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify({
    messages: [{ id: "u", role: "user", parts: [{ type: "text", text }] }], context: { selected: null, visibleJobIds: [] }, ...extra,
  }) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(identity, "getViewer").mockResolvedValue(viewer);
  vi.spyOn(matching, "findOpenings").mockResolvedValue(matches);
  vi.mocked(sourcePolicies).mockResolvedValue([SourcePolicy.parse(catalogue.sources[0])]);
  vi.mocked(takeAiTurn).mockResolvedValue(true);
});

test("an allowed question is counted once and answered by the model", async () => {
  vi.mocked(createModelFromEnv).mockReturnValue(answering());
  expect(await (await ask("Hello there")).text()).toContain("AI answer");
  expect(takeAiTurn).toHaveBeenCalledExactlyOnceWith(viewer, "question");
});

test("at the limit the model is never called and guided steps answer", async () => {
  const model = answering();
  vi.mocked(createModelFromEnv).mockReturnValue(model);
  vi.mocked(takeAiTurn).mockResolvedValue(false);
  const text = await (await ask("Which roles fit me right now?")).text();
  expect(text).toContain("Today's AI questions are used up. Guided mode");
  expect(text).toContain('"toolName":"findOpenings"');
  const free = await ask("Hello there");
  expect(free.status).toBe(429);
  expect((await free.json()).code).toBe("daily-limit");
  expect(model.doStreamCalls).toHaveLength(0);
});

test("a model that never answers becomes guided steps after 25 seconds", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(createModelFromEnv).mockReturnValue(new MockLanguageModelV4({ doStream: () => new Promise(() => {}) }));
  try {
    const answer = ask("Which roles fit me right now?");
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await (await answer).text()).toContain("The AI isn't answering right now. Guided mode");
  } finally { vi.useRealTimers(); }
});

test("a model that fails before answering becomes guided steps, without its error text", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(createModelFromEnv).mockReturnValue(failing());
  const text = await (await ask("Which roles fit me right now?")).text();
  expect(log).toHaveBeenCalledWith("ai-failure", expect.stringContaining('"where":"chat"'));
  expect(JSON.stringify(log.mock.calls)).not.toContain("Which roles");
  log.mockRestore();
  expect(text).toContain("The AI isn't answering right now. Guided mode");
  expect(text).toContain('"toolName":"findOpenings"');
  expect(text).not.toContain("sk-private");
  expect((await ask("Hello there")).status).toBe(502);
});

test("guided steps are free", async () => {
  vi.mocked(createModelFromEnv).mockReturnValue(answering());
  await (await ask("Which roles fit me right now?", { guided: true })).text();
  expect(takeAiTurn).not.toHaveBeenCalled();
});
