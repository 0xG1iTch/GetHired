import { afterEach, expect, test, vi } from "vitest";
import { logAiFailure } from "@/lib/ai-failure";

const log = vi.spyOn(console, "error").mockImplementation(() => {});
afterEach(() => log.mockClear());

test("ARCH-70 an AI failure is logged with its type and status, never with its text", () => {
  const refused = Object.assign(new Error("Bad request: 'my private question'"), {
    name: "AI_APICallError", statusCode: 429, requestBodyValues: { prompt: "my private question" }, responseBody: "my private question",
  });
  logAiFailure("chat", refused);
  logAiFailure("practice", Object.assign(new Error("Failed after 2 attempts: my private question"), { name: "AI_RetryError", lastError: refused }));
  for (const [i, where] of ["chat", "practice"].entries())
    expect(log.mock.calls[i]).toEqual(["ai-failure", JSON.stringify({ where, type: "AI_APICallError", status: 429 })]);
  expect(JSON.stringify(log.mock.calls)).not.toContain("private");
});

test.each([undefined, null, "text"])("logging never throws on an odd error (%s)", (odd) => {
  expect(() => logAiFailure("skill-suggestions", odd)).not.toThrow();
  expect(log).toHaveBeenCalledOnce();
});
