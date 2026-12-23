// Read-only career agent configured from server environment (ARCH-05, ARCH-24, ARCH-33).
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { ToolLoopAgent, isStepCount, type LanguageModel } from "ai";
import type { Viewer } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { AGENT_INSTRUCTIONS, AGENT_MAX_STEPS, createReadTools } from "./tools";

export function createModelFromEnv(): LanguageModel | null {
  const env = getServerEnv();
  if (!env.MODEL_BASE_URL || !env.MODEL_NAME || !env.MODEL_API_KEY) {
    return null;
  }

  return createOpenAICompatible({
    name: "gethired-model",
    baseURL: env.MODEL_BASE_URL,
    apiKey: env.MODEL_API_KEY,
  }).chatModel(env.MODEL_NAME);
}

export function createCareerAgent({ model, viewer }: { model: LanguageModel; viewer: Viewer }) {
  return new ToolLoopAgent({
    model,
    instructions: AGENT_INSTRUCTIONS,
    tools: createReadTools(viewer),
    stopWhen: isStepCount(AGENT_MAX_STEPS),
  });
}
