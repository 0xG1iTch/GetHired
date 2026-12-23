// Streaming chat endpoint for the read-only GetHired assistant (M1, ARCH-23 to ARCH-33, ARCH-68, ARCH-71).
import { createAgentUIStreamResponse } from "ai";
import { z } from "zod";
import { createCareerAgent } from "@/agent/career-agent";
import { AGENT_TIMEOUT_MS } from "@/agent/tools";
import { ChatContext } from "@/lib/contracts";
import { createModelFromEnv } from "@/lib/model";
import { identity } from "@/services/identity";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

const ChatRequestSchema = z.object({
  messages: z.array(z.unknown()).min(1).max(100),
  context: ChatContext.optional(),
});

function problem(status: number, code: string, title: string, detail: string) {
  return Response.json(
    { type: "about:blank", title, status, code, detail },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(req: Request) {
  const viewer = await identity.getViewer();
  if (!viewer) {
    return problem(401, "unauthenticated", "Sign in required", "Sign in to use the assistant.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problem(400, "invalid", "Invalid JSON body", "Send a JSON request with a messages array.");
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return problem(400, "invalid", "Invalid chat request", "Provide at least one message in the expected format.");
  }

  let model;
  try {
    model = createModelFromEnv();
  } catch {
    return problem(
      503,
      "model-unavailable",
      "Assistant unavailable",
      "The assistant model configuration is incomplete.",
    );
  }

  if (!model) {
    return problem(
      503,
      "model-unavailable",
      "Assistant unavailable",
      "The assistant isn't configured yet. Every section works without it.",
    );
  }

  try {
    const agent = createCareerAgent({ model, viewer });
    return await createAgentUIStreamResponse({
      agent,
      uiMessages: parsed.data.messages,
      abortSignal: req.signal,
      timeout: AGENT_TIMEOUT_MS,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return problem(
      502,
      "model-unavailable",
      "Assistant unavailable",
      "Could not reach the assistant right now. Try again in a moment.",
    );
  }
}
