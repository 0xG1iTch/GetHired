"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pencil, X } from "lucide-react";
import "./ask-card.css";

export type AskOption = { id: string; label: string; hint?: string };
type Props = {
  question: string; hint?: string; options: AskOption[]; onPick: (id: string) => void; disabled?: boolean;
  /** Several answers allowed: the picked ids, and the button that moves on. */
  picked?: readonly string[]; onDone?: () => void;
  /** An answer in the student's own words. */
  write?: { label: string; send: (text: string) => void };
  onBack?: () => void; onSkip?: () => void; onClose?: () => void;
  /** Moves the focus here when the question changes, so the number keys work at once. */
  focus?: boolean;
};

/** One question, numbered answers. Number and arrow keys work once the focus is inside the card. */
export function AskCard({ question, hint, options, onPick, disabled, picked, onDone, write, onBack, onSkip, onClose, focus }: Props) {
  const card = useRef<HTMLDivElement>(null), [text, setText] = useState("");
  useEffect(() => { if (focus) card.current?.focus(); }, [question, focus]);
  const send = () => { if (!write || !text.trim()) return; write.send(text.trim()); setText(""); };
  return <div ref={card} role="group" aria-label={question} tabIndex={-1} className="ask-card" onKeyDown={(e) => {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const at = Number(e.key);
    if (!disabled && at >= 1 && at <= options.length) { e.preventDefault(); onPick(options[at - 1].id); return; }
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const all = [...card.current!.querySelectorAll<HTMLButtonElement>(".ask-option")], now = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(now + move + all.length) % all.length]?.focus();
  }}>
    <div className="ask-head"><div><strong>{question}</strong>{hint && <small>{hint}</small>}</div>
      {onClose && <button type="button" className="ask-icon" aria-label="Close" onClick={onClose}><X size={18} aria-hidden="true" /></button>}</div>
    <ul>{options.map((option, i) => { const on = picked?.includes(option.id); return <li key={option.id}>
      <button type="button" className="ask-option" disabled={disabled} aria-pressed={picked ? on : undefined} onClick={() => onPick(option.id)}>
        <kbd aria-hidden="true">{i + 1}</kbd><span><b>{option.label}</b>{option.hint && <small>{option.hint}</small>}</span>
        {on ? <Check size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}</button></li>; })}</ul>
    {write && <div className="ask-write"><Pencil size={16} aria-hidden="true" />
      <input value={text} maxLength={60} aria-label={write.label} placeholder={write.label} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); send(); } }} />
      {text.trim() && <button type="button" onClick={send}>Add</button>}</div>}
    {(onBack || onSkip || onDone) && <div className="ask-foot">
      {onBack ? <button type="button" onClick={onBack}><ArrowLeft size={15} className="mr-1 inline" aria-hidden="true" />Back</button> : <span />}
      <span className="flex gap-2">{onSkip && !picked?.length && <button type="button" onClick={onSkip}>Skip</button>}
        {onDone && !!picked?.length && <button type="button" className="ask-go" onClick={onDone}>Continue</button>}</span></div>}
  </div>;
}
