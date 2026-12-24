"use client";
import { useId, useState } from "react";
import { Globe, MapPin, Plane } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { Choice, Choices } from "@/components/ui/choice";
import { LogoPicker } from "@/components/ui/logo-picker";
import { cities } from "@/lib/cities";
import { eventKinds, topics, whenText, whereText, type EventDraft, type TechEvent, type Topic } from "@/lib/events";
import { isShortLink } from "@/lib/listing";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const optional = <span className="font-normal text-muted-foreground">(optional)</span>;
/** The facts of an event, with a live preview. Used by students and on the Review page. */
export function EventFields({ start }: { start: EventDraft & { logo?: string } }) {
  const id = useId();
  const [e, set] = useState({ ...start, logo: start.logo ?? "" });
  const put = (change: Partial<typeof e>) => set((now) => ({ ...now, ...change }));
  const place = e.place as TechEvent["place"] | "";
  const toggle = (topic: Topic, on: boolean) => put({ topics: on ? [...e.topics, topic] : e.topics.filter((t) => t !== topic) });
  return <>
    <div className="preview" aria-label="Preview"><CompanyLogo name={e.organizer.trim() || e.title.trim() || "?"} logo={e.logo} /><div className="min-w-0"><strong>{e.title.trim() || "Event name"}</strong>
      <p>{[whenText({ startsOn: e.startsOn || null, endsOn: e.endsOn || null }), place && whereText({ place, city: e.city || null, country: e.country || null })].filter(Boolean).join(" · ")}</p></div></div>
    <div className="grid gap-5 sm:grid-cols-2">
      <label>Event name<input name="title" required minLength={3} maxLength={120} value={e.title} onChange={(x) => put({ title: x.target.value })} className={input} /></label>
      <label>Its page<input name="url" type="url" required maxLength={300} value={e.url} onChange={(x) => put({ url: x.target.value })} placeholder="https://" className={input} />
        {isShortLink(e.url.trim()) && <span role="status" className="mt-1 block text-sm">This is a short link. Open it, then paste the address of the page it leads to.</span>}</label>
    </div>
    <Choices legend="What kind of event?" small>{Object.entries(eventKinds).map(([value, title]) => <Choice key={value} name="kind" value={value} title={title} required checked={e.kind === value} onChange={() => put({ kind: value })} />)}</Choices>
    <Choices legend={<>What is it about? {optional}</>} hint="Up to 4. This is how it reaches the right students." small>{(Object.entries(topics) as [Topic, string][]).map(([value, title]) => <Choice key={value} type="checkbox" name="topics" value={value} title={title} checked={e.topics.includes(value)}
      disabled={e.topics.length >= 4 && !e.topics.includes(value)} onChange={(x) => toggle(value, x.target.checked)} />)}</Choices>
    <Choices legend="Where?">
      <Choice name="place" value="morocco" icon={MapPin} title="In Morocco" required checked={place === "morocco"} onChange={() => put({ place: "morocco" })} />
      <Choice name="place" value="online" icon={Globe} title="Online" hint="People join from anywhere" checked={place === "online"} onChange={() => put({ place: "online" })} />
      <Choice name="place" value="abroad" icon={Plane} title="In another country" checked={place === "abroad"} onChange={() => put({ place: "abroad" })} />
    </Choices>
    {place === "abroad" && <label>Country<input name="country" required minLength={2} maxLength={40} value={e.country} onChange={(x) => put({ country: x.target.value })} className={`${input} max-w-md`} /></label>}
    {(place === "morocco" || place === "abroad") && <label>City {optional}<input name="city" list={place === "morocco" ? `${id}-cities` : undefined} maxLength={80} value={e.city} onChange={(x) => put({ city: x.target.value })} autoComplete="off" className={`${input} max-w-md`} /></label>}
    <datalist id={`${id}-cities`}>{cities.map((c) => <option key={c} value={c} />)}</datalist>
    <fieldset className="grid min-w-0 gap-5 sm:grid-cols-3"><legend className="mb-1 font-medium">When?</legend><p className="text-sm text-muted-foreground sm:col-span-3">Leave a date empty when it isn&apos;t announced.</p>
      <label>First day<input name="startsOn" type="date" value={e.startsOn} onChange={(x) => put({ startsOn: x.target.value })} className={input} /></label>
      <label>Last day<input name="endsOn" type="date" min={e.startsOn || undefined} value={e.endsOn} onChange={(x) => put({ endsOn: x.target.value })} className={input} /></label>
      <label>Register before<input name="registerBy" type="date" value={e.registerBy} onChange={(x) => put({ registerBy: x.target.value })} className={input} /></label></fieldset>
    <div className="grid gap-5 sm:grid-cols-2">
      <label>Organizer {optional}<input name="organizer" maxLength={100} value={e.organizer} onChange={(x) => put({ organizer: x.target.value })} className={input} /></label>
      <label>What happens there, in one sentence {optional}<input name="about" minLength={5} maxLength={200} value={e.about} onChange={(x) => put({ about: x.target.value })} className={input} /></label>
    </div>
    <LogoPicker of={e.organizer || e.title} initial={e.logo} onChange={(logo) => put({ logo })} />
  </>;
}
