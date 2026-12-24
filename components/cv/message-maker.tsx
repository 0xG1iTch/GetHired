"use client";
import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { AskCard } from "@/components/ui/ask-card";
import { Button } from "@/components/ui/button";
import { type Letter, mailApps } from "@/lib/apply";
import { type Language, languageName, suggestLanguage, type Written } from "@/lib/language";
import { blanksIn, message, type MessageFacts, type Situation, situations } from "@/lib/messages";

/** Pick a situation, get a message written from the student's own facts, change it, then send it from their own mailbox. */
export function MessageMaker({ facts, offers = [], written = [], to = "", first = null }: { facts: Omit<MessageFacts, "offer">; offers?: string[]; /** Their live offers, to suggest a language. */ written?: readonly Written[]; to?: string; first?: Situation | null }) {
  const [id, setId] = useState<Situation | null>(first), [picked, setLanguage] = useState<Language | null>(null), [long, setLong] = useState(false), [offer, setOffer] = useState(offers[0] ?? null);
  const [edited, setEdited] = useState<Letter | null>(null), [copied, setCopied] = useState<"" | "yes" | "no">("");
  // Without an open offer, only the messages that need none are proposed first.
  const list = [...situations].sort((a, b) => offers.length ? Number(b.offer) - Number(a.offer) : Number(a.offer) - Number(b.offer));
  const again = () => { setEdited(null); setCopied(""); };
  if (!id) return <AskCard question="What do you want to do?" hint={offers.length ? undefined : "This company has no open offer here. The first two work without one."} options={list.map(({ id, label, hint }) => ({ id, label, hint }))} onPick={(next) => { setId(next as Situation); again(); }} />;
  const chosen = situations.find((one) => one.id === id)!, advice = suggestLanguage(written, chosen.offer ? offer : null), language = picked ?? advice.language;
  const text = edited ?? message(id, { ...facts, offer }, language, long), blanks = blanksIn(`${text.subject}\n${text.body}`), apps = mailApps(chosen.to === "company" ? to : "", text);
  const toggle = (label: string, on: boolean, press: () => void) => <button type="button" aria-pressed={on} onClick={() => { press(); again(); }}>{label}</button>;
  return <div className="message-maker">
    <div className="message-top"><strong>{chosen.label}</strong><button type="button" className="underline underline-offset-4" onClick={() => { setId(null); again(); }}>Choose another</button></div>
    <div className="message-options">
      <span role="group" aria-label="Language">{toggle("Français", language === "fr", () => setLanguage("fr"))}{toggle("English", language === "en", () => setLanguage("en"))}</span>
      <span role="group" aria-label="Length">{toggle("Short", !long, () => setLong(false))}{toggle("Longer", long, () => setLong(true))}</span>
      {chosen.offer && offers.length > 1 && <label>Offer<select value={offer ?? ""} onChange={(e) => { setOffer(e.target.value); again(); }}>{offers.map((title) => <option key={title}>{title}</option>)}</select></label>}
    </div>
    <p className="message-language">Suggested: <b>{languageName[advice.language]}</b>. {advice.why} Send a CV in the same language.</p>
    {chosen.to === "company" && <label>Subject<input value={text.subject} maxLength={150} onChange={(e) => setEdited({ ...text, subject: e.target.value })} /></label>}
    <label>Message<textarea value={text.body} rows={Math.min(18, text.body.split("\n").length + 3)} maxLength={3000} onChange={(e) => { setEdited({ ...text, body: e.target.value }); setCopied(""); }} /></label>
    <p role="status" data-ready={!blanks.length || undefined}>{blanks.length ? <>Only you know this, fill it in: <b>{blanks.join(", ")}</b></> : <><Check size={16} aria-hidden="true" />Nothing left to fill in. Read it once, then send it.</>}</p>
    <div className="flex flex-wrap gap-3">
      <Button type="button" data-use="message" className="h-11 px-5" onClick={() => navigator.clipboard.writeText(chosen.to === "company" ? `${text.subject}\n\n${text.body}` : text.body).then(() => setCopied("yes"), () => setCopied("no"))}>{copied === "yes" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{copied === "yes" ? "Copied" : "Copy"}</Button>
      {chosen.to === "company" && <><Button asChild variant="outline" className="h-11 px-5"><a data-use="message" href={apps.gmail} target="_blank" rel="noreferrer"><Mail size={17} aria-hidden="true" />Gmail</a></Button>
        <Button asChild variant="outline" className="h-11 px-5"><a data-use="message" href={apps.outlook} target="_blank" rel="noreferrer">Outlook</a></Button></>}
    </div>
    {copied === "no" && <p role="alert">Your browser blocked the copy. Select the message and copy it yourself.</p>}
  </div>;
}
