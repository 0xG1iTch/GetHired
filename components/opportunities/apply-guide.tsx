"use client";
import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { type Language, languageName, suggestLanguage } from "@/lib/language";
import { letter, mailApps, type Letter } from "@/lib/apply";

type Props = { educationText: string | null; to: string; subject: string; title: string | null; company: string | null; internship: boolean; proof: { skills: string; projects: string }[] };
/** Applying by email, step by step. The message opens in the student's own mailbox, and GetHired never sends or keeps it. */
export function ApplyGuide({ to, subject, educationText, ...about }: Props) {
  const advice = suggestLanguage(about.title ? [{ title: about.title, educationText }] : [], about.title);
  const first = (language: Language): Letter => { const text = letter(about, language); return { subject: subject || text.subject, body: text.body }; };
  const [language, setLanguage] = useState(advice.language), [text, setText] = useState(() => first(advice.language)), [copied, setCopied] = useState<"" | "yes" | "no">("");
  const blanks = [...new Set(text.body.match(/\[[^\]\n]{2,40}\]/g) ?? [])], apps = mailApps(to, text);
  const choose = (next: Language) => { setLanguage(next); setText(first(next)); setCopied(""); };
  const copy = () => navigator.clipboard.writeText(`${text.subject}\n\n${text.body}`).then(() => setCopied("yes"), () => setCopied("no"));
  return <div>
    <p>{about.title ? "This employer takes applications by email" : "No role is open, but it takes applications by email"}: <strong className="break-all">{to}</strong></p>
    <div className="mt-5 grid gap-5">
      <Choices legend="Language" small>
        <Choice name="letter-language" value="fr" title="Français" checked={language === "fr"} onChange={() => choose("fr")} />
        <Choice name="letter-language" value="en" title="English" checked={language === "en"} onChange={() => choose("en")} />
      </Choices>
      <p className="-mt-3 text-sm text-muted-foreground">Suggested: <b className="font-medium text-foreground">{languageName[advice.language]}</b>. {advice.why} Send a CV in the same language.</p>
      <div className="grid gap-3"><p className="font-medium">Your message</p>
        <label>Subject<input value={text.subject} maxLength={150} onChange={(e) => setText({ ...text, subject: e.target.value })} className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
        <label>Message<textarea value={text.body} rows={14} maxLength={4000} onChange={(e) => { setText({ ...text, body: e.target.value }); setCopied(""); }} className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
        <p role="status" className="text-sm">{blanks.length ? <>Still to fill in: <strong>{blanks.join(", ")}</strong></> : "Every blank is filled in."}</p></div>
      <div className="grid gap-2"><p className="font-medium">Send it from your own mailbox</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild className="h-11 px-5"><a href={apps.gmail} target="_blank" rel="noreferrer"><Mail size={17} aria-hidden="true" />Open in Gmail</a></Button>
          <Button asChild variant="outline" className="h-11 px-5"><a href={apps.outlook} target="_blank" rel="noreferrer">Outlook</a></Button>
          <Button asChild variant="outline" className="h-11 px-5"><a href={apps.other}>My mail app</a></Button>
          <Button type="button" variant="outline" className="h-11 px-5" onClick={copy}>{copied === "yes" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{copied === "yes" ? "Copied" : "Copy"}</Button>
        </div>
        {copied === "no" && <p role="alert" className="text-sm">Your browser blocked the copy. Select the message and copy it yourself.</p>}
        <p className="text-sm text-muted-foreground">Attach your CV as a PDF named with your own name, read it once more, then press send there. GetHired never sends or keeps this message.</p></div>
    </div>
  </div>;
}
