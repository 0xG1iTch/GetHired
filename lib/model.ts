// The one place that turns the MODEL_* settings into an AI SDK model (ARCH-05, ARCH-33). Server only; agent/ never imports it (ARCH-18).
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import { getServerEnv } from "@/lib/env";

export function createModelFromEnv(): LanguageModel | null {
  const env = getServerEnv();
  if (!env.MODEL_BASE_URL || !env.MODEL_NAME || !env.MODEL_API_KEY) return null;
  const effort = env.MODEL_REASONING_EFFORT;
  return createOpenAICompatible({
    name: "gethired-model",
    baseURL: env.MODEL_BASE_URL,
    apiKey: env.MODEL_API_KEY,
    // ARCH-05 only allows models with structured output, so send the schema instead of asking for any JSON.
    supportsStructuredOutputs: true,
    // Some models only accept tools at one reasoning level, so it is a setting (see .env.example).
    ...(effort ? { transformRequestBody: (body) => ({ ...body, reasoning_effort: effort }) } : {}),
  }).chatModel(env.MODEL_NAME);
}
