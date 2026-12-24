"use client";
import { useState } from "react";
import type { ChatContext } from "@/lib/contracts";

type Step = { name: string; does: string; ask: string };

/** Every question the guided steps can answer here. Each one is a button, so nobody has to guess the wording (ARCH-25, UX-35). */
export function guidedSteps({ selected, visibleJobIds }: ChatContext, focusedId?: string): Step[] {
  const open = focusedId ? visibleJobIds.indexOf(focusedId) + 1 : 0;
  const one = selected?.kind === "job" ? "this role" : open ? `role ${open}` : visibleJobIds.length ? "the first role" : null;
  const name = open ? "this role" : one;
  return [
    { name: "What to do next", does: "Reads your profile and lists your next steps.", ask: "What should I do next?" },
    { name: "Find offers for me", does: "Ranks the live offers by your confirmed skills.", ask: "Find jobs based on my profile" },
    ...(one ? [
      { name: `Explain ${name}`, does: "Shows what it asks for, what you show and what is missing.", ask: `Explain ${one}` },
      { name: `Prepare me for ${name}`, does: "Gives you one exercise for a skill it needs.", ask: `Prepare me for ${one}` },
    ] : []),
    ...(!selected && visibleJobIds.length > 1 ? [{ name: "Compare the first two", does: "Puts the top two roles side by side.", ask: "Compare the first two roles" }] : []),
    { name: "Compare career paths", does: "Scores all the roles against your skills.", ask: "Which career direction fits me?" },
    { name: "What to learn next", does: "Shows your practice steps for this week.", ask: "What should I learn next?" },
    { name: "My applications", does: "Lists what you track and the follow-ups due.", ask: "My applications" },
    { name: "My confirmed skills", does: "Lists the skills that count in your scores.", ask: "Show my confirmed skills" },
  ];
}

type Props = { guided: boolean; setGuided: (on: boolean) => void; context: ChatContext; focusedId?: string; busy: boolean; run: (text: string) => void };
export function AnswerMode({ guided, setGuided, context, focusedId, busy, run }: Props) {
  const [open, setOpen] = useState(true);
  const steps = guidedSteps(context, focusedId);
  return <div className="chat-mode">
    <fieldset>
      <legend>Answer with</legend>
      {([[false, "AI"], [true, "Guided steps"]] as const).map(([on, name]) => <label key={name}>
        <input type="radio" name="answer-mode" checked={guided === on} onChange={() => { setGuided(on); setOpen(true); }} />{name}</label>)}
    </fieldset>
    <p aria-live="polite">{guided ? "No AI. Pick a step and I answer from your saved data. It doesn't use your daily AI questions." : "Ask anything in your own words. AI can be wrong, so check the offer itself."}</p>
    {guided && <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{steps.length} steps you can run</summary>
      <ul>{steps.map((step) => <li key={step.name}><button type="button" disabled={busy} onClick={() => { setOpen(false); run(step.ask); }}>
        <strong>{step.name}</strong><span>{step.does}</span></button></li>)}</ul>
    </details>}
  </div>;
}
