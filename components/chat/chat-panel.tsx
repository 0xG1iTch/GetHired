// Owner: Mohamed. M1: streaming chat panel calling /api/chat with visible tool steps.
// Messages stay in browser memory only so withdrawn stories never persist (ARCH-31, UX-03).
"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart } from "ai/ui";
import { AlertCircleIcon, CheckCircle2Icon, Loader2Icon, RotateCcwIcon, SendIcon, SquareIcon } from "lucide-react";
import { usePageContext } from "./page-context";
import { Button } from "@/components/ui/button";

const STARTER_PROMPTS = [
  "Which roles fit me right now?",
  "Sort my openings by fit only",
];

function toolLabel(name: string): { active: string; done: string; failed: string } {
  if (name === "findOpenings") {
    return {
      active: "Checking matching openings…",
      done: "Checked matching openings",
      failed: "Could not check matching openings",
    };
  }
  return {
    active: `Running ${name}…`,
    done: `Completed ${name}`,
    failed: `Failed ${name}`,
  };
}

function openingCount(output: unknown): number | null {
  if (!output || typeof output !== "object" || !("openings" in output)) return null;
  const openings = (output as { openings?: unknown }).openings;
  return Array.isArray(openings) ? openings.length : null;
}

function sourceLinks(output: unknown): { href: string; label: string }[] {
  if (!output || typeof output !== "object" || !("sources" in output) || !Array.isArray(output.sources)) return [];
  return output.sources.flatMap((source: unknown) => {
    if (!source || typeof source !== "object" || !("href" in source) || typeof source.href !== "string" || !source.href.startsWith("/opportunities/") || source.href.includes("\\")) return [];
    return [{ href: source.href, label: "kind" in source && source.kind === "story" ? "Read source story" : "View source role" }];
  });
}

function friendlyError(error: Error): string {
  const message = error.message;
  if (message.includes("model-unavailable") || message.includes("isn't configured")) {
    return "The assistant isn't configured yet. Every section works without it.";
  }
  if (message.includes("unauthenticated") || message.includes("Sign in")) {
    return "Sign in again to use the assistant.";
  }
  return "Could not get an answer right now. Every section works without the assistant.";
}

export function ChatPanel() {
  const context = usePageContext();
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);
  const { messages, sendMessage, status, stop, regenerate, error, clearError } = useChat({ transport });
  const [input, setInput] = useState("");

  const isBusy = status === "submitted" || status === "streaming";

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    clearError();
    void sendMessage({ text: trimmed }, { body: { context } });
    setInput("");
  }

  return (
    <div className="flex min-h-full flex-col gap-4">
      <p className="rounded border bg-muted p-2 text-xs" aria-label="Assistant context">{context.selected ? `Selected ${context.selected.kind}: ${context.selected.id}` : context.visibleJobIds.length ? `${context.visibleJobIds.length} roles in your visible shortlist` : "No role selected"}</p>
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex flex-1 flex-col gap-3"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-3 text-sm text-muted-foreground">
            <p>
              Ask about roles that fit your confirmed skills. The assistant only reads from the same services as the pages — it never edits your profile or applies for you.
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isBusy}
                  onClick={() => submit(prompt)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "ml-6 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground"
                  : "flex flex-col gap-2 text-sm text-foreground"
              }
            >
              <span className="sr-only">{message.role === "user" ? "You:" : "Assistant:"}</span>
              {message.parts.map((part, index) => {
                if (isToolUIPart(part)) {
                  const labels = toolLabel(getToolName(part));
                  if (part.state === "output-available") {
                    const count = openingCount(part.output);
                    return (
                      <div
                        key={part.toolCallId}
                        className="flex items-center gap-2 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"
                      >
                        <CheckCircle2Icon aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                        <span>
                          {labels.done}
                          {count !== null ? ` · ${count} ${count === 1 ? "role" : "roles"}` : ""}
                        </span>
                        {sourceLinks(part.output).map(source => <a key={source.href} href={source.href} className="text-primary underline">{source.label}</a>)}
                      </div>
                    );
                  }
                  if (part.state === "output-error") {
                    return (
                      <div
                        key={part.toolCallId}
                        className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive"
                      >
                        <AlertCircleIcon aria-hidden="true" className="size-3.5 shrink-0" />
                        <span>{labels.failed}</span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={part.toolCallId}
                      className="flex items-center gap-2 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"
                    >
                      <Loader2Icon aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
                      <span>{labels.active}</span>
                    </div>
                  );
                }

                if (isTextUIPart(part) && part.text) {
                  return (
                    <p key={`${message.id}-text-${index}`} className="whitespace-pre-wrap leading-relaxed">
                      {part.text}
                    </p>
                  );
                }

                return null;
              })}
            </div>
          ))
        )}

        {isBusy && messages.at(-1)?.role === "user" ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin" />
            <span>Thinking…</span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive"
          >
            <p>{friendlyError(error)}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit text-foreground"
              onClick={() => {
                clearError();
                void regenerate({ body: { context } });
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Try again
            </Button>
          </div>
        ) : null}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="sticky bottom-0 flex gap-2 border-t bg-card pt-3"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask the assistant
        </label>
        <input
          id="assistant-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={isBusy}
          placeholder="Ask about matching roles…"
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        />
        {isBusy ? (
          <Button type="button" variant="outline" size="icon" aria-label="Stop" onClick={() => void stop()} className="size-10 shrink-0">
            <SquareIcon aria-hidden="true" className="size-4" />
          </Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()} className="size-10 shrink-0">
            <SendIcon aria-hidden="true" className="size-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
