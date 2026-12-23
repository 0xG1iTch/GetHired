// The one place that turns the MODEL_* settings into an AI SDK model (ARCH-05, ARCH-33). Server only; agent/ never imports it (ARCH-18).
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { EmbeddingModel, LanguageModel } from "ai";
import { getServerEnv } from "@/lib/env";

export function createModelFromEnv(): LanguageModel | null {
  const env = getServerEnv();
  if (!env.MODEL_BASE_URL || !env.MODEL_NAME || !env.MODEL_API_KEY) return null;
  // Luna rejects tools at the provider default. Keep explicit deployment settings authoritative.
  const luna = env.MODEL_NAME === "gpt-5.6-luna" && new URL(env.MODEL_BASE_URL).origin === "https://api.openai.com";
  const effort = env.MODEL_REASONING_EFFORT ?? (luna ? "none" : undefined);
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

/** Turns text into vectors for the story search. shortcut: OpenAI's address only, add a MODEL_* setting for another provider. */
export function createEmbedderFromEnv(): EmbeddingModel | null {
  const env = getServerEnv();
  if (!env.MODEL_BASE_URL || !env.MODEL_API_KEY || new URL(env.MODEL_BASE_URL).origin !== "https://api.openai.com") return null;
  return createOpenAICompatible({ name: "gethired-model", baseURL: env.MODEL_BASE_URL, apiKey: env.MODEL_API_KEY })
    .embeddingModel("text-embedding-3-small");
}
