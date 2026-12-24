"use client";
import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

const found = (school: string, company: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${school.trim() || "1337"} ${company}`)}`;
const notes = {
  fr: (school: string, company: string) => `Bonjour [prénom], j'étudie à ${school} et je vise [un stage backend] chez ${company}. Toi aussi tu viens de ${school} : comment es-tu entré(e), et qu'est-ce qu'on t'a demandé ? Merci !`,
  en: (school: string, company: string) => `Hi [first name], I study at ${school} and I'm aiming for [a backend internship] at ${company}. You come from ${school} too: how did you get in, and what did they ask? Thank you!`,
};
/** Finds people from the same school on LinkedIn, in the student's own account, with a first message to adapt. We hold no name and no contact. */
export function ReachOut({ company }: { company: string }) {
  const [school, setSchool] = useState("1337"), [language, setLanguage] = useState<"fr" | "en">("fr"), [copied, setCopied] = useState(false);
  const from = school.trim() || "1337", note = notes[language](from, company);
  return <details className="mt-5 border-t pt-4"><summary className="w-fit cursor-pointer py-1 font-medium underline underline-offset-4">Talk to someone from 1337 who works there</summary>
    <ol className="steps">
      <li><strong>Find them on LinkedIn</strong><span>People whose profile names both your school and {company}. Look for someone in the kind of work you want.</span>
        <span className="mt-2 flex flex-wrap items-end gap-3"><label className="text-sm">School<input value={school} maxLength={60} onChange={(e) => setSchool(e.target.value)} className="mt-1 block h-11 w-40 rounded-md border bg-background px-3 text-foreground" /></label>
          <Button asChild className="h-11 px-5"><a href={found(school, company)} target="_blank" rel="noreferrer">Search <ExternalLink size={16} aria-hidden="true" /></a></Button></span></li>
      <li><strong>Send a short first message</strong><span>Ask one precise question. Don&apos;t ask for a job in the first message.</span>
        <span className="mt-2 flex gap-4 text-sm">{(["fr", "en"] as const).map((l) => <button key={l} type="button" aria-pressed={language === l} className={`min-h-11 underline-offset-4 ${language === l ? "font-semibold text-foreground" : "underline"}`} onClick={() => { setLanguage(l); setCopied(false); }}>{l === "fr" ? "Français" : "English"}</button>)}</span>
        <p className="mt-1 rounded-md border bg-background p-3">{note}</p>
        <Button type="button" variant="outline" className="mt-2 h-11 px-5" onClick={() => navigator.clipboard.writeText(note).then(() => setCopied(true), () => {})}>{copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{copied ? "Copied" : "Copy it"}</Button></li>
      <li><strong>Share back what you learn</strong><span>Your own experience helps the next student, without your name.</span></li>
    </ol>
  </details>;
}
