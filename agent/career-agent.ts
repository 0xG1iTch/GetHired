// Read-only career agent. The route passes the model in from lib/model.ts, so agent/ never sees settings or keys (ARCH-18, ARCH-24).
import { ToolLoopAgent, isStepCount, type LanguageModel } from "ai";
import type { Viewer } from "@/lib/contracts";
import { AGENT_INSTRUCTIONS, AGENT_MAX_STEPS, createReadTools } from "./tools";

export function createCareerAgent({ model, viewer }: { model: LanguageModel; viewer: Viewer }) {
  return new ToolLoopAgent({
    model,
    instructions: AGENT_INSTRUCTIONS,
    tools: createReadTools(viewer),
    stopWhen: isStepCount(AGENT_MAX_STEPS),
  });
}
