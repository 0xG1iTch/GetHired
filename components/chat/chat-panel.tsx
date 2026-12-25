// Owner: Mohamed. M1: streaming chat panel calling /api/chat with visible tool steps.
// Messages stay in browser memory only so withdrawn stories never persist (ARCH-31, UX-03).
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { getToolName, isTextUIPart, isToolUIPart } from "ai/ui";
import { AlertCircleIcon, ArrowRightIcon, CheckCircle2Icon, Loader2Icon, RotateCcwIcon, SendIcon, SquareIcon } from "lucide-react";
import type { NextStep } from "@/services/next-steps";
import { Prose } from "./prose";
import { openingIds, ToolResult } from "./results";
import { useConversation } from "./conversation";
import { usePageContext } from "./page-context";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { AnswerMode, GuidedCard } from "./guided-steps";
import { pagePrompts } from "./page-prompts";
import { useKeyboard } from "./use-keyboard";
import { Button } from "@/components/ui/button";

const TOOL_NAMES: Record<string, string> = {
  getProfileEvidence: "your confirmed skills", suggestPaths: "career paths", careerRoles: "the career map", explainMatch: "this role",
  getCompany: "the company", getExperiences: "student stories", searchStories: "student stories", suggestPractice: "a practice task",
};

function toolLabel(name: string): { active: string; done: string; failed: string } {
  if (name === "findOpenings") {
    return {
      active: "Reading the offers…",
      done: "Read the offers",
      failed: "Couldn't read the offers",
    };
  }
  return {
    active: `Reading ${TOOL_NAMES[name] ?? "your data"}…`,
    done: `Read ${TOOL_NAMES[name] ?? "your data"}`,
    failed: `Couldn't read ${TOOL_NAMES[name] ?? "your data"}`,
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
  if (message.includes("stale-context")) return "That list changed. Reload the page, then ask again.";
  if (message.includes("daily-limit")) {
    return "Today's AI questions are used up. They come back tomorrow. Questions like “What should I do next?” and “Compare the first two roles” still work without AI.";
  }
  if (message.includes("model-unavailable") || message.includes("isn't configured")) {
    return "I can't answer that one without AI. I can answer these:";
  }
  if (message.includes("unauthenticated") || message.includes("Sign in")) {
    return "Sign in again to use the assistant.";
  }
  return "No answer came back. Try again, or keep going: every page works without me.";
}

type Guide = (mode: "compare"|"edit"|"track"|"skills"|"skip"|"investigate", index?:number, focus?:string) => void;
/** The one thing to do now, worked out from the student's own data. It stays one tap away during a conversation (UX-110). */
type Next = { label: string; href: string; run?: () => void };
export function ChatPanel({ inline = false, onGuide, focusedId, next, pinned, welcome, children }: { inline?: boolean; onGuide?: Guide; focusedId?:string; next?: Next; pinned?:React.ReactNode; welcome?:React.ReactNode; children?:React.ReactNode } = {}) {
  const path = usePathname() ?? "", keyboard = useKeyboard();
  const { label, ...page } = usePageContext();
  const [pageOrderFor, setPageOrderFor] = useState<string>();
  const { chat, input, setInput, guided, setGuided } = useConversation();
  const { messages, sendMessage, status, stop, regenerate, error, clearError } = useChat({ chat });

  const lastList = messages.slice().reverse().flatMap(m => m.parts.slice().reverse())
    .find(p => isToolUIPart(p) && getToolName(p) === "findOpenings" && p.state === "output-available");
  const chatIds = lastList && isToolUIPart(lastList) ? openingIds(lastList.output) : undefined;
  // An empty chat list never hides the roles on the page.
  const listId = lastList && isToolUIPart(lastList) ? lastList.toolCallId : undefined;
  const fromChat = !!chatIds?.length && !page.selected && (pageOrderFor !== listId || !page.visibleJobIds.length);
  const context = fromChat ? { selected: null, visibleJobIds: chatIds } : page;
  const prompts = pagePrompts(path, context);
  // The panel opens with the student's own next steps, read again when they come from another page or track an offer.
  const [steps, setSteps] = useState<NextStep[] | null>(null), loaded = useRef(false);
  const empty = !messages.length;
  useEffect(() => {
    if (inline) return;
    let abort = new AbortController();
    const read = () => { abort.abort(); abort = new AbortController();
      fetch("/api/next-steps", { signal: abort.signal }).then((r) => r.ok ? r.json() : { steps: [] }).then((d: { steps: NextStep[] }) => { loaded.current = true; setSteps(d.steps); }, () => {}); };
    if (empty || !loaded.current) read();
    window.addEventListener("career-change", read);
    return () => { abort.abort(); window.removeEventListener("career-change", read); };
  }, [inline, empty, label]);
  const [first] = steps ?? [], now = inline ? next : first && { label: first.label, href: first.href } as Next;
  const followUps: [string, string][] = [
    ...(inline ? [["Find jobs for me","Find jobs based on my profile"], ["Next skill", "What should I learn next?"], ["Confirm a skill", "Review skills"]] as [string, string][] : prompts.slice(0, 2).map((prompt) => [prompt, prompt] as [string, string])),
    ...((!inline || fromChat) && context.visibleJobIds.length >= 2 && !prompts[0].startsWith("Compare") ? [["Compare the first two", "Compare the first two roles"]] as [string, string][] : []),
    ...(context.selected?.kind === "job" ? [["Prepare for this role", "Prepare me for this role"]] as [string, string][]
      : context.visibleJobIds.length >= 2 ? [["Prepare for role 2", "Prepare me for the second role"]] as [string, string][] : []),
  ];
  const isBusy = status === "submitted" || status === "streaming";

  // The newest question goes to the top with its answer under it, so a long answer is read from its start. Any scroll by the student wins.
  const log = useRef<HTMLDivElement>(null), follow = useRef(true), placed = useRef(0), asked = useRef(0);
  useEffect(() => {
    const scroller = log.current;
    if (!scroller) return;
    const onScroll = () => { if (Math.abs(scroller.scrollTop - placed.current) > 4) follow.current = false; };
    scroller.addEventListener("scroll", onScroll);
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const scroller = log.current, questions = scroller?.querySelectorAll("[data-turn=user]") ?? [], question = questions[questions.length - 1];
    if (questions.length !== asked.current) { asked.current = questions.length; follow.current = true; }
    // Never move the page while they fill in the setup or a tracking form above their keyboard.
    if (!scroller || !question || !follow.current || document.activeElement?.closest("#mission-setup,.decision")) return;
    scroller.scrollTop += question.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
    placed.current = scroller.scrollTop;
  }, [messages, status, error, keyboard]);

  // The guided question is the last thing in the messages. Asking for it brings it into view.
  const [asking, setAsking] = useState(true), card = useRef<HTMLDivElement>(null), called = useRef(false);
  useEffect(() => { if (called.current) card.current?.scrollIntoView({ block: "nearest" }); }, [guided, asking]);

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
    void sendMessage({ text: trimmed }, { body: { context, guided } });
    setInput("");
  }

  return (
    <div className={inline ? "agent-thread" : "side-thread"}>
      <p className="chat-about" aria-label="Assistant context" data-plain={!page.selected && !chatIds?.length || undefined}><span>About</span> {context.selected ? label ?? `this ${context.selected.kind === "job" ? "offer" : "company"}` : context.visibleJobIds.length ? fromChat ? `the ${context.visibleJobIds.length} roles from this chat` : label ?? `${context.visibleJobIds.length} roles on this page` : "your profile and all live offers"}
        {!!chatIds?.length && !page.selected && !!page.visibleJobIds.length && <> <button type="button" className="underline" onClick={() => setPageOrderFor(fromChat ? listId : undefined)}>Use the {fromChat ? "page" : "chat"} list</button></>}
      </p>
      <div
        ref={log}
        data-chat-scroll=""
        aria-busy={isBusy}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex flex-1 flex-col gap-3"
      >
        {pinned}
        {inline && welcome && (messages.length ? <details className="chat-brief"><summary>Your next step</summary>{welcome}</details> : welcome)}
        {messages.length === 0 ? (
          inline ? null : <div className="flex flex-col gap-6">
            {!guided && <div className={context.selected ? undefined : "order-1"}>
              <h3 className="chat-title">{context.selected ? `Ask about ${label ?? "this page"}` : "Ask me anything"}</h3>
              <div className="mt-3 flex flex-col gap-2">
                {prompts.map((prompt) => (
                  <button key={prompt} type="button" disabled={isBusy} onClick={() => submit(prompt)} className="chat-prompt">{prompt}</button>
                ))}
              </div>
            </div>}
            <div aria-live="off">
              <h3 className="chat-title">Your next steps</h3>
              {steps === null ? <p className="mt-2 text-sm text-muted-foreground">Reading your profile…</p>
                : !steps.length ? <p className="mt-2 text-sm text-muted-foreground">Nothing is waiting for you right now. Ask me about a role or a company.</p>
                : <ol className="chat-steps">{steps.map((step) => <li key={step.href + step.title}>
                    <Link href={step.href}>{step.companyId && <CompanyLogo name={step.title} logo={logoOf(step.companyId)} size="sm" />}{step.title}</Link><p>{step.why}</p>
                    {!!step.also?.length && <><h4>Other roles to review</h4><ul className="chat-also">{step.also.map((offer) => <li key={offer.href} className="boxed"><Link href={offer.href}><CompanyLogo name={offer.company} logo={logoOf(offer.companyId)} size="sm" /><span>{offer.title}<small>{offer.company}</small></span><b>{offer.fit}%</b></Link></li>)}</ul></>}</li>)}</ol>}
            </div>
            <p className="order-2 text-xs text-muted-foreground">I read your confirmed skills, the offers and approved stories. The agent never edits your profile or applies for you.</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              data-turn={message.role}
              data-latest-turn={message === messages.at(-1) ? "" : undefined}
              className={
                message.role === "user" ? "chat-user" : "chat-answer"
              }
            >
              <span className="sr-only">{message.role === "user" ? "You:" : "Assistant:"}</span>
              {message.parts.map((part, index) => {
                if (isToolUIPart(part)) {
                  const labels = toolLabel(getToolName(part));
                  if (part.state === "output-available") {
                    const count = openingCount(part.output);
                    return (
                      <div key={part.toolCallId} className="grid gap-2">
                      <div className="chat-step">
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
                        className="chat-step text-destructive"
                        >
                        <AlertCircleIcon aria-hidden="true" className="size-3.5 shrink-0" />
                        <span>{labels.failed}</span>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={part.toolCallId}
                      className="chat-step"
                      >
                      <Loader2Icon aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
                      <span>{labels.active}</span>
                    </div>
                  );
                }

                if (isTextUIPart(part) && part.text) {
                  const key = `${message.id}-text-${index}`;
                  if (message.role === "user") return <p key={key}>{part.text}</p>;
                  const text = <Prose key={key} text={part.text} />;
                  // Keep unsolicited repeat lists available without burying the cards.
                  const repeats = (part.text.match(/https?:\/\/|\bfit\s*:?\s*\d/gi) ?? []).length >= 2;
                  const hasCards = repeats && message.parts.some(p => isToolUIPart(p) &&
                    getToolName(p) === "findOpenings" && p.state === "output-available" && openingCount(p.output));
                  return hasCards ? <details key={key} className="break-words">
                    <summary>More from the agent</summary>{text}
                  </details> : text;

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
            {/model-unavailable|isn't configured/.test(error.message) ? <div className="flex flex-wrap gap-2">{["What should I do next?", "Which roles fit me right now?", "What should I learn next?"].map((question) =>
              <button key={question} type="button" className="chat-chip text-foreground" onClick={() => submit(question)}>{question}</button>)}</div> : <Button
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
            </Button>}
          </div>
        ) : null}
        {children}
        {guided && asking && <div ref={card} aria-live="off"><GuidedCard context={context} focusedId={focusedId} busy={isBusy} run={submit} onClose={() => setAsking(false)} /></div>}
      </div>

      {!guided && (inline || messages.length > 0) && <div className="chat-prompts" role="group" aria-label="Suggestions">
        {now && messages.length > 0 && (now.run ? <button type="button" className="chat-chip" data-next="" onClick={now.run}>{now.label}<ArrowRightIcon aria-hidden="true" className="size-3.5" /></button>
          : <Link href={now.href} className="chat-chip" data-next="">{now.label}<ArrowRightIcon aria-hidden="true" className="size-3.5" /></Link>)}
        {followUps.map(([name, prompt]) => <button key={name} type="button" disabled={isBusy} className="chat-chip" onClick={() => submit(prompt)}>{name}</button>)}
      </div>}
      <form data-use="ask"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="chat-composer"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask the assistant
        </label>
        <textarea
          id="assistant-input"
          rows={1}
          enterKeyHint="send"
          value={input}
          maxLength={4000}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
          }}
          placeholder={guided ? "Something else? Type it here…" : inline ? "Ask about your next step…" : context.selected?.kind === "job" ? "Ask about this role…" : "Ask about roles, companies or skills…"}
        />
        <AnswerMode guided={guided} setGuided={setGuided} asking={asking} onAsk={() => { called.current = true; setAsking(true); }} busy={isBusy} />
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
