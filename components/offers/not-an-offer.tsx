"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, FileQuestion, List, ListChecks, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReadResult } from "@/services/read-listing";

/** Where the event form finds the text, so nobody pastes it twice. It stays in this browser tab. */
export const EVENT_TEXT = "gethired-event-text";
const what = {
  several: [ListChecks, "This post has several roles", "Choose the one you want to add. You can come back for the others."],
  event: [CalendarDays, "This is an event, not a job", "Add it to Events, so students who like the topic can find it."],
  "talent-pool": [Users, "No role is open here", "The company keeps your profile for later. Add the company instead, and check its careers page from time to time."],
  "company-list": [List, "This is a list of companies, not one offer", "Open the careers page of the ones you like, then paste one of their offers here."],
  "not-offer": [FileQuestion, "This doesn't look like a job offer", "We found no role, company or way to apply. Paste the whole offer, from its title to how to apply."],
} as const;

/** What a pasted text is when it isn't one offer, and the useful next step for it. */
export function NotAnOffer({ result, text, busy, onRead }: { result: ReadResult; text: string; busy: boolean; onRead: (text: string) => void }) {
  const router = useRouter();
  if (result.kind === "offer") return null;
  const [Icon, title, about] = what[result.kind], { company } = result.draft;
  return <div className="note" role="status">
    <p className="flex items-center gap-2 font-semibold"><Icon size={19} aria-hidden="true" />{title}</p>
    <p className="mt-1 text-muted-foreground">{about}</p>
    {result.kind === "several" && <ul className="choice-grid">{result.parts.map((part, i) => <li key={i}><button type="button" className="choice w-full text-left" disabled={busy} onClick={() => onRead(part.text)}><b>{part.title}</b></button></li>)}</ul>}
    <div className="mt-3 flex flex-wrap items-center gap-4">
      {result.kind === "event" && <Button type="button" className="h-11 px-5" onClick={() => { try { sessionStorage.setItem(EVENT_TEXT, text); } catch { /* the form then opens empty */ } router.push("/events/new"); }}>Add it as an event</Button>}
      {(result.kind === "talent-pool" || result.kind === "company-list") && <Link href={`/companies/new${company && result.kind === "talent-pool" ? `?name=${encodeURIComponent(company)}` : ""}`} className="inline-flex min-h-11 items-center underline">{company && result.kind === "talent-pool" ? `Add ${company}` : "Add a company"}</Link>}
      <button type="button" className="min-h-11 underline" disabled={busy} onClick={() => onRead(text)}>It is one offer, read it anyway</button>
    </div>
  </div>;
}
