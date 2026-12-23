// The request the configured model really receives: no network, fetch is replaced (ARCH-05).
import { generateText, tool } from "ai";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";

let sent: Record<string, unknown>[] = [];

function reply(content: string) {
  vi.stubGlobal("fetch", async (_url: unknown, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return Response.json({
      id: "1", object: "chat.completion", created: 1, model: "test-model",
      choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content } }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    });
  });
}

// Settings are read once per process, so every test loads the module again.
const load = async () => (await import("@/lib/model")).createModelFromEnv();

const ask = async () => generateText({
  model: (await load())!,
  prompt: "Hello",
  tools: { look: tool({ inputSchema: z.object({}), execute: async () => "ok" }) },
});

beforeEach(() => {
  vi.resetModules();
  sent = [];
  vi.stubEnv("MODEL_BASE_URL", "https://model.example/v1");
  vi.stubEnv("MODEL_NAME", "test-model");
  vi.stubEnv("MODEL_API_KEY", "test-key");
  vi.stubEnv("MODEL_REASONING_EFFORT", "");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("the reasoning level is sent with tools when it is set", async () => {
  vi.stubEnv("MODEL_REASONING_EFFORT", "none");
  reply("Hi");
  await ask();
  expect(sent[0]).toMatchObject({ model: "test-model", reasoning_effort: "none" });
  expect(sent[0].tools).toHaveLength(1);
});

test("no reasoning level is sent when it is empty, for providers without one", async () => {
  reply("Hi");
  await ask();
  expect(sent[0]).not.toHaveProperty("reasoning_effort");
});

test("an unknown reasoning level is refused", async () => {
  vi.stubEnv("MODEL_REASONING_EFFORT", "off");
  await expect(load()).rejects.toThrow(/MODEL_REASONING_EFFORT/);
});

test("skill extraction sends its schema, not just a request for JSON", async () => {
  reply('{"proposals":[]}');
  const { extractSkillsWithModel } = await import("@/services/evidence");
  await extractSkillsWithModel({ projectId: "p", projectName: "Fictional", files: ["a.ts"], excerpt: "x" });
  expect(sent[0].response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true } });
});
