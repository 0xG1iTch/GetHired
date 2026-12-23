// Owner: Mohamed. M1: streaming chat panel calling /api/chat with visible tool steps.
// Messages stay in browser memory only so withdrawn stories never persist (ARCH-31, UX-03).
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { getToolName, isTextUIPart, isToolUIPart } from "ai/ui";
import { AlertCircleIcon, CheckCircle2Icon, Loader2Icon, RotateCcwIcon, SendIcon, SquareIcon } from "lucide-react";
import { openingIds, ToolResult } from "./results";
import { useConversation } from "./conversation";
import { usePageContext } from "./page-context";
import { Button } from "@/components/ui/button";

const STARTER_PROMPTS = [
  "Help me get hired",
  "Which roles fit me right now?",
  "Sort my openings by fit only",
  "Suggest career paths from my confirmed skills",
  "What do interviewers really ask about SQL?",
];

const TOOL_NAMES: Record<string, string> = {
  getProfileEvidence: "your confirmed skills", suggestPaths: "career paths", explainMatch: "this role",
  getCompany: "the company", getExperiences: "student stories", searchStories: "student stories", suggestPractice: "a practice task",
};

function toolLabel(name: string): { active: string; done: string; failed: string } {
  if (name === "findOpenings") {
    return {
      active: "Checking matching openings…",
      done: "Checked matching openings",
      failed: "Could not check matching openings",
    };
  }
  return {
    active: `Checking ${TOOL_NAMES[name] ?? "your data"}…`,
    done: `Checked ${TOOL_NAMES[name] ?? "your data"}`,
    failed: `Could not check ${TOOL_NAMES[name] ?? "your data"}`,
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
  if (message.includes("stale-context")) return "That list changed. Refresh your opportunities and choose again.";
  if (message.includes("daily-limit")) {
    return "Today's AI questions are used up. Guided questions still work, such as “Help me get hired” or “Compare the first two roles”.";
  }
  if (message.includes("model-unavailable") || message.includes("isn't configured")) {
    return "Try a guided question such as “Help me get hired” or “Compare the first two roles”.";
  }
  if (message.includes("unauthenticated") || message.includes("Sign in")) {
    return "Sign in again to use the assistant.";
  }
  return "Could not get an answer right now. Every section works without the assistant.";
}

type Guide = (mode: "compare"|"edit"|"track"|"skills"|"skip"|"investigate", index?:number, focus?:string) => void;
export function ChatPanel({ inline = false, onGuide, focusedId }: { inline?: boolean; onGuide?: Guide; focusedId?:string } = {}) {
  const page = usePageContext();
  const [usePage, setUsePage] = useState(inline);
  const { chat, input, setInput, guided, setGuided } = useConversation();
  const { messages, sendMessage, status, stop, regenerate, error, clearError } = useChat({ chat });

  const lastList = messages.slice().reverse().flatMap(m => m.parts.slice().reverse())
    .find(p => isToolUIPart(p) && getToolName(p) === "findOpenings" && p.state === "output-available");
  const chatIds = lastList && isToolUIPart(lastList) ? openingIds(lastList.output) : undefined;
  // An empty chat list never hides the roles on the page.
  const fromChat = !!chatIds?.length && !page.selected && (!usePage || !page.visibleJobIds.length);
  const context = fromChat ? { selected: null, visibleJobIds: chatIds } : page;
  const prompts = inline
    ? [context.visibleJobIds.length ? "Explain the first role" : "Help me get hired", "My applications", "My action plan"]
    : STARTER_PROMPTS;
  const isBusy = status === "submitted" || status === "streaming";

  // Follow the newest message, unless the student scrolled up to read.
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useEffect(() => {
    const scroller = log.current?.closest("[data-chat-scroll]");
    if (!scroller) return;
    let last = scroller.scrollTop;
    const onScroll = () => {
      if (scroller.scrollTop < last) follow.current = false;
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 40) follow.current = true;
      last = scroller.scrollTop;
    };
    scroller.addEventListener("scroll", onScroll);
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const scroller = log.current?.closest("[data-chat-scroll]");
    if (scroller && messages.length && follow.current) scroller.scrollTop = scroller.scrollHeight;
  }, [messages, status, error]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    clearError();
    if (onGuide) {
      const q = trimmed.toLowerCase();
      const focus = trimmed.match(/^focus on ([\p{L}][\p{L} -]{1,50})[.!]?$/iu)?.[1]?.trim();
      const index = /\bsecond\b|#2\b|role 2\b/.test(q) ? 1 : /\bthird\b|#3\b|role 3\b/.test(q) ? 2 :
        /\bfirst\b|#1\b|role 1\b/.test(q) ? 0 : focusedId ? page.visibleJobIds.indexOf(focusedId) : page.visibleJobIds.length === 1 ? 0 : -1;
      const mode = /(?:edit|change|update|review) (?:my )?(?:mission|preferences|search)/.test(q) || focus ? "edit" :
        /(?:confirm|review|add) (?:my |a )?(?:skill|contribution)/.test(q) ? "skills" :
        !fromChat && page.visibleJobIds.length >= 2 && /^compare (the )?first two( roles)?[.?]?$/.test(q) ? "compare" :
        !fromChat && page.visibleJobIds[index] && page.visibleJobIds.indexOf(context.visibleJobIds[index]) === index ?
          /^(skip|dismiss|i don.t like)/.test(q) ? "skip" :
          /^(track|i applied|i.ve applied)/.test(q) ? "track" :
          /^investigate/.test(q) ? "investigate" : null : null;
      if (mode) { onGuide(mode,index,focus); setInput(""); return; }
    }
    follow.current = true;
    if (/shortlist|openings|roles fit|help me get hired/i.test(trimmed)) setUsePage(false);
    void sendMessage({ text: trimmed }, { body: { context, guided } });
    setInput("");
  }

  return (
    <div className="flex min-h-full flex-col gap-4">
      <p className="rounded border bg-muted p-2 text-xs" aria-label="Assistant context">{context.selected ? `Discussing the selected ${context.selected.kind}` : context.visibleJobIds.length ? `${context.visibleJobIds.length} openings in this list` : "No role selected"}</p>
      <label className="text-xs"><input type="checkbox" checked={guided} onChange={e => setGuided(e.target.checked)} /> Use guided steps without AI</label>
      {!!chatIds?.length && !page.selected && <p className="text-xs">{fromChat ? "Using the order from this chat." : "Using the order on the page."} {!!page.visibleJobIds.length && <button className="underline" onClick={() => setUsePage(fromChat)}>Use {fromChat ? "page" : "chat"} order</button>}</p>}
      <div
        ref={log}
        data-chat-scroll={inline ? "" : undefined}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex flex-1 flex-col gap-3"
      >
        {messages.length === 0 ? (
          inline ? null : <div className="flex flex-col gap-3 text-sm text-muted-foreground">
            <p>
              Ask a question to compare jobs or practise for interviews. The agent never edits your profile or applies for you.
            </p>
            <div className={inline ? "flex flex-wrap gap-2" : "flex flex-col gap-2"}>
              {prompts.map((prompt) => (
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
                      <div key={part.toolCallId}>
                      <div
                        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"
                      >
                        <CheckCircle2Icon aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                        <span>
                          {labels.done}
                          {count !== null ? ` · ${count} ${count === 1 ? "role" : "roles"}` : ""}
                        </span>
                        {sourceLinks(part.output).map(source => <a key={source.href} href={source.href} className="text-primary underline">{source.label}</a>)}
                      </div>
                      <ToolResult name={getToolName(part)} output={part.output} />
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
                      {part.text.replace(/\*\*(.+?)\*\*/g, "$1").split(/\((\/opportunities\/[\w%#.-]+)\)/).map((piece, i) =>
                        i % 2 ? <Link key={i} href={piece} className="text-primary underline">Open</Link> : piece)}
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
                void regenerate({ body: { context, guided } });
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Try again
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        {inline && <button disabled={isBusy} className="underline" onClick={() => submit("My action plan")}>Next skill</button>}
        {inline && <button disabled={isBusy} className="underline" onClick={() => submit("Review skills")}>Confirm a skill</button>}
        {(!inline || fromChat) && context.visibleJobIds.length >= 2 && <button disabled={isBusy} className="underline" onClick={() => submit("Compare the first two roles")}>Compare first two</button>}
        {(context.selected?.kind === "job" || context.visibleJobIds.length >= 2) && <button disabled={isBusy} className="underline" onClick={() => submit(context.selected ? "Prepare me for this role" : "Prepare me for the second role")}>{context.selected ? "Prepare for this role" : "Prepare for role 2"}</button>}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="sticky -bottom-4 -mb-4 flex gap-2 border-t bg-card pt-3 pb-4"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask the assistant
        </label>
        <input
          id="assistant-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={isBusy}
          placeholder={inline ? "Ask about your next step…" : "Ask about matching roles…"}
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
