"use client";
import { useState } from "react";
import { AskCard } from "@/components/ui/ask-card";
import type { ChatContext } from "@/lib/contracts";

type Step = { name: string; does: string; ask: string };

/** Every question the guided steps can answer here. Each one is a button, so nobody has to guess the wording (ARCH-25, UX-35). */
export function guidedSteps({ selected, visibleJobIds }: ChatContext, focusedId?: string): Step[] {
  const open = focusedId ? visibleJobIds.indexOf(focusedId) + 1 : 0;
  const one = selected?.kind === "job" ? "this role" : open ? `role ${open}` : visibleJobIds.length ? "the first role" : null;
  const name = open ? "this role" : one;
  return [
    { name: "Show my next steps", does: "Reads your profile and lists what to do first.", ask: "What should I do next?" },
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
const FIRST = 4; // one short question at a time; the rest is one tap away
export function AnswerMode({ guided, setGuided, context, focusedId, busy, run }: Props) {
  const [open, setOpen] = useState(true), [all, setAll] = useState(false);
  const steps = guidedSteps(context, focusedId), shown = all ? steps : steps.slice(0, FIRST);
  return <div className="chat-mode">
    <fieldset>
      <legend>Answer with</legend>
      {([[false, "AI"], [true, "Guided steps"]] as const).map(([on, name]) => <label key={name}>
        <input type="radio" name="answer-mode" checked={guided === on} onChange={() => { setGuided(on); setOpen(true); }} />{name}</label>)}
    </fieldset>
    {guided && open && <AskCard question="What do you want to do next?" hint="No AI. I answer from your saved data, and it doesn't use your daily questions." disabled={busy}
      options={[...shown.map((step) => ({ id: step.name, label: step.name, hint: step.does })), ...(all ? [] : [{ id: "more", label: `${steps.length - FIRST} more choices` }])]}
      onPick={(id) => { const step = steps.find((s) => s.name === id); if (!step) return setAll(true); setOpen(false); setAll(false); run(step.ask); }}
      onBack={all ? () => setAll(false) : undefined} onClose={() => setOpen(false)} />}
    {guided && !open && <button type="button" className="chat-next" disabled={busy} onClick={() => setOpen(true)}>Choose the next step</button>}
    {!guided && <p>AI can be wrong, so check the offer itself.</p>}
  </div>;
}
