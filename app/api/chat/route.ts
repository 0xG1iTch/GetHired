// Streaming chat endpoint for the read-only GetHired assistant (M1, ARCH-23 to ARCH-33, ARCH-68, ARCH-71).
import { createAgentUIStream, createUIMessageStreamResponse, type UIMessageChunk } from "ai";
import { notices } from "@/agent/career-brief";
import { z } from "zod";
import { createCareerAgent } from "@/agent/career-agent";
import { logAiFailure } from "@/lib/ai-failure";
import { createModelFromEnv } from "@/lib/model";
import { takeAiTurn } from "@/services/ai-limits";
import { AGENT_TIMEOUT_MS } from "@/agent/tools";
import { listQuestion, shortlistReply } from "@/agent/shortlist";
import { checkedShortlist } from "@/services/agent-reads";
import { studentBrief } from "@/services/next-steps";
import { guidedResponse, interpret } from "@/agent/guided";
import { AppError, ChatContext } from "@/lib/contracts";
import { identity } from "@/services/identity";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

const ChatRequestSchema = z.object({
  messages: z.array(z.object({ id: z.string().max(200), role: z.enum(["user", "assistant"]),
    parts: z.array(z.unknown()).max(100),
  })).min(1).max(100),
  context: ChatContext.optional(),
  guided: z.boolean().optional(),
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

// The provider's first answer decides: an error before any output (no credit, bad key, outage) can still become guided steps.
async function started(stream: ReadableStream<UIMessageChunk>): Promise<ReadableStream<UIMessageChunk> | null> {
  const reader = stream.getReader();
  const head: UIMessageChunk[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done || value.type === "error") return null;
    head.push(value);
    if (value.type !== "start" && value.type !== "start-step") break;
  }
  return new ReadableStream({
    start(controller) { for (const chunk of head) controller.enqueue(chunk); },
    async pull(controller) {
      const { value, done } = await reader.read();
      if (done) controller.close(); else controller.enqueue(value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

export async function POST(req: Request) {
  const viewer = await identity.getViewer();
  if (!viewer) {
    return problem(401, "unauthenticated", "Sign in required", "Sign in to use the assistant.");
  }

  const rawText = await req.text();
  if (rawText.length > 100_000) return problem(413, "invalid", "Request too large", "Shorten your conversation and try again.");
  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return problem(400, "invalid", "Invalid JSON body", "Send a JSON request with a messages array.");
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return problem(400, "invalid", "Invalid chat request", "Provide at least one message in the expected format.");
  }

  const last = parsed.data.messages.at(-1);
  const input = z.array(z.object({ type: z.literal("text"), text: z.string().trim().min(1).max(4000) })).length(1).safeParse(last?.parts);
  if (!input.success || last?.role !== "user") return problem(400, "invalid", "Invalid message", "Send one text question.");
  const question = input.data[0].text;
  const intent = interpret(question);
  const followUp = !intent.ordinal && !parsed.data.context?.selected && parsed.data.context?.visibleJobIds.length
    && !["refuse","role","paths","tracking","memory","learning","prepare"].includes(intent.action ?? "")
    ? listQuestion(question) : undefined;
  if (!followUp && ["tracking","memory","learning","updates"].includes(intent.action ?? "")) {
    return guidedResponse(viewer, { selected:null, visibleJobIds:[] }, question, req.signal);
  }
  let model;
  try {
    model = followUp ? null : createModelFromEnv();
  } catch (error) {
    logAiFailure("chat", error);
    return problem(
      503,
      "model-unavailable",
      "Assistant unavailable",
      "The assistant model configuration is incomplete.",
    );
  }

  if ((!model || parsed.data.guided) && !intent.action && !followUp) {
    return problem(
      503,
      "model-unavailable",
      "Assistant unavailable",
      "The assistant isn't configured yet. Every section works without it.",
    );
  }

  try {
    const freshList = ["plan", "paths", "role"].includes(intent.action ?? "") || (intent.action === "find" && !intent.ordinal);
    const { context, matches } = await checkedShortlist(viewer, (followUp || !freshList) && parsed.data.context
      ? parsed.data.context : { selected: null, visibleJobIds: [] });
    if (followUp) return await shortlistReply(viewer, matches, followUp);
    if (!model || parsed.data.guided) return guidedResponse(viewer, context, question, req.signal);
    // Never replay client-supplied assistant text or tool results (stale stories / forged outputs).
    // Current-run tool results are generated by the server. User turns carry conversational intent.
    const messages = parsed.data.messages.filter(m => m.role === "user").map(m => ({ ...m,
      parts: m.parts.filter((part): part is { type: "text"; text: string } => !!part && typeof part === "object" && "type" in part && part.type === "text" && "text" in part && typeof part.text === "string"),
    }));
    if (!messages.length || !messages.at(-1)?.parts.length) return problem(400, "invalid", "Invalid message", "Send a text message.");
    // ARCH-25, ARCH-E15: without AI, a question the guided steps know still gets an answer.
    const withoutAi = (code: "daily-limit" | "model-unavailable", reason: string) => intent.action
      ? guidedResponse(viewer, context, question, req.signal, reason)
      : problem(code === "daily-limit" ? 429 : 502, code, "Assistant unavailable", reason);
    if (!await takeAiTurn(viewer, "question")) return withoutAi("daily-limit", "Today's AI questions are used up.");
    // The AI starts every answer knowing the student. If that read fails it can still use its tools.
    const student = await studentBrief(viewer).catch(() => null);
    const agent = createCareerAgent({ model, viewer, context, question, student });
    const stream = await started(await createAgentUIStream({
      agent,
      uiMessages: messages,
      onError: (error) => {
        if (!req.signal.aborted) logAiFailure("chat", error);
        return "The assistant could not complete this request. Try again.";
      },
      abortSignal: req.signal,
      timeout: AGENT_TIMEOUT_MS,
    }));
    if (!stream && !req.signal.aborted) return withoutAi("model-unavailable", "The AI isn't answering right now.");
    if (!stream) return new Response(null, { status: 499 });
    const note = intent.action === "plan"
      ? notices(viewer, intent.scope).catch(() => "") : "";
    return createUIMessageStreamResponse({
      headers: { "Cache-Control": "private, no-store" },
      stream: stream.pipeThrough(new TransformStream<UIMessageChunk, UIMessageChunk>({
        async transform(chunk, controller) {
          if (chunk.type === "finish" && !req.signal.aborted) {
            const delta = await note;
            if (delta) {
              const id = crypto.randomUUID();
              controller.enqueue({ type:"text-start", id });
              controller.enqueue({ type:"text-delta", id, delta:"\n" + delta });
              controller.enqueue({ type:"text-end", id });
            }
          }
          controller.enqueue(chunk);
        },
      })),
    });
  } catch (error) {
    if (error instanceof AppError && ["not-found", "invalid"].includes(error.code)) {
      return problem(409, "stale-context", "List changed", "Refresh the shortlist and select a role again.");
    }
    if (!req.signal.aborted) logAiFailure("chat", error);
    return problem(
      502,
      "model-unavailable",
      "Assistant unavailable",
      "Could not reach the assistant right now. Try again in a moment.",
    );
  }
}
