// ARCH-05, M3/M6. Inspect the actual SDK request with a fictional provider response.
import { afterEach, expect, test, vi } from "vitest";
import { getServerEnv } from "@/lib/env";
import { extractSkillsWithModel } from "@/services/evidence";

vi.mock("@/lib/env", () => ({ getServerEnv:vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

test.each([
  ["https://api.openai.com/v1", "gpt-5.6-luna", "none", "json_schema"],
  ["https://api.openai.com/v1", "gpt-4.1-mini", undefined, "json_schema"],
  ["https://example.com/v1", "gpt-5.6-luna", undefined, "json_schema"],
])("extraction on %s with %s uses compatible settings", async (base, name, effort, format) => {
  vi.mocked(getServerEnv).mockReturnValue({ MODEL_BASE_URL:base, MODEL_NAME:name, MODEL_API_KEY:"fictional" });
  const send = vi.fn<(url: unknown, init: RequestInit) => Promise<Response>>(async () => Response.json({
    choices:[{ index:0, message:{ role:"assistant", content:'{"proposals":[]}' }, finish_reason:"stop" }],
    usage:{ prompt_tokens:1, completion_tokens:1, total_tokens:2 },
  }));
  vi.stubGlobal("fetch",send);
  await extractSkillsWithModel({projectId:"demo", projectName:"Fictional", files:["test.ts"], excerpt:"Test"});
  const body = JSON.parse(String(send.mock.calls[0][1].body));
  expect(body.reasoning_effort).toBe(effort);
  expect(body.response_format.type).toBe(format);
  expect(JSON.stringify(body.messages)).toContain("JSON");
});
