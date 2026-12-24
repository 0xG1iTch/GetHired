"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { addEventAction } from "@/app/(app)/events/actions";
import { PictureText } from "@/components/ocr/picture-text";
import { EVENT_TEXT } from "@/components/offers/not-an-offer";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { similarEvents } from "@/lib/duplicates";
import { readEvent, whenText, type EventDraft, type TechEvent } from "@/lib/events";
import { addText } from "@/lib/picture-text";
import { EventFields } from "./event-fields";

const empty: EventDraft = { title: "", kind: "", organizer: "", about: "", topics: [], startsOn: "", endsOn: "", registerBy: "", place: "", city: "", country: "", url: "" };
/** Paste an announcement or fill it in by hand. The text is read on the device by plain rules: no AI, and it is never sent. */
export function EventForm({ events, reviewer }: { events: TechEvent[]; reviewer: boolean }) {
  const [state, save, saving] = useActionState(addEventAction, null);
  const [text, setText] = useState(""), [start, setStart] = useState(empty), [round, setRound] = useState(0), [read, setRead] = useState(false), [key, setKey] = useState({ title: "", startsOn: "", endsOn: "", url: "" });
  const heading = useRef<HTMLHeadingElement>(null);
  function fill(from: string) {
    const draft = readEvent(from);
    setStart(draft); setKey(draft); setRound((r) => r + 1); setRead(true);
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: "start" }); });
  }
  useEffect(() => { // the offer form hands over a text that turned out to be an event
    let handed: string | null = null;
    try { handed = sessionStorage.getItem(EVENT_TEXT); sessionStorage.removeItem(EVENT_TEXT); } catch { /* storage is off */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the browser's storage once, after hydration
    if (handed) { setText(handed); fill(handed); }
  }, []);
  const twins = key.title.trim().length > 2 ? similarEvents({ id: null, title: key.title, startsOn: key.startsOn || null, endsOn: key.endsOn || null, url: key.url || "https://unknown.invalid" }, events) : [];
  return <div className="grid gap-8">
    <section className="grid gap-4 rounded-lg border p-5" aria-labelledby="paste">
      <h2 id="paste" className="text-xl font-semibold">1. Paste the announcement</h2>
      <PictureText onText={(more) => setText((now) => addText(now, more))}>
        <label>Its text <span className="font-normal text-muted-foreground">(optional)</span><textarea rows={6} maxLength={12000} value={text} onChange={(e) => setText(e.target.value)} placeholder="From LinkedIn, a WhatsApp group, the organizer's page…" className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
      </PictureText>
      <p className="text-sm text-muted-foreground">It is read on your device and never sent.</p>
      <Button type="button" className="h-11 w-fit px-5" disabled={text.trim().length < 20} onClick={() => fill(text)}>Fill in the form from it</Button>
    </section>
    <section aria-labelledby="check">
      <h2 id="check" ref={heading} tabIndex={-1} className="scroll-mt-5 text-xl font-semibold">2. Check the details</h2>
      {read && <p role="status" className="mt-1">Here is what we found. Check every line, and add what is empty.</p>}
      <form key={round} className="mt-4 grid gap-6 rounded-lg border p-5" onChange={(e) => { const f = new FormData(e.currentTarget), of = (n: string) => String(f.get(n) ?? ""); setKey({ title: of("title"), startsOn: of("startsOn"), endsOn: of("endsOn"), url: of("url") }); }} onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => save(data));
      }}>
        <EventFields start={start} />
        <div className="grid gap-3 border-t pt-5">
          {twins.length > 0 && <div className="note" role="status"><p className="font-semibold">We may already have this event</p><ul>{twins.map((t) => <li key={t.id}>{t.title}, {whenText(t)}</li>)}</ul><div className="mt-2"><Choice type="checkbox" name="different" value="on" required title="Mine is a different event" /></div></div>}
          <p className="text-muted-foreground">Only you see it until a reviewer checks it. Nobody sees that it came from you.</p>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" className="h-11 px-5" disabled={saving}>{saving ? "Saving…" : "Send for review"}</Button>
            {reviewer && <Button type="submit" name="intent" value="publish" variant="outline" className="h-11 px-5" disabled={saving}>Publish now (reviewer)</Button>}
          </div>
          {state && <p role="alert">{state.message}</p>}
        </div>
      </form>
    </section>
  </div>;
}
