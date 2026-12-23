// Read-only career agent configured from server environment (ARCH-05, ARCH-24, ARCH-33).
import { ToolLoopAgent, isStepCount, type LanguageModel } from "ai";
import type { Viewer, ChatContext } from "@/lib/contracts";
import { AGENT_INSTRUCTIONS, AGENT_MAX_STEPS, createReadTools } from "./tools";

export function createCareerAgent({ model, viewer, context }: { model: LanguageModel; viewer: Viewer; context?: ChatContext }) {
  return new ToolLoopAgent({
    model,
    instructions: AGENT_INSTRUCTIONS,
    tools: createReadTools(viewer, context),
    stopWhen: isStepCount(AGENT_MAX_STEPS),
  });
}
