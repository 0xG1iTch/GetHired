import type { Metadata } from "next";
import Link from "next/link";
import { EventCard } from "@/components/events/event-card";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { EventKind, eventKinds, forPerson, topics } from "@/lib/events";
import { getInterests, listEvents, myEvents } from "@/services/events";
import { getPreferences } from "@/services/preferences";
import { requireViewer } from "../viewer";
import { removeEventAction, reviewEventAction, saveInterestsAction } from "./actions";

export const metadata: Metadata = { title: "Events" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const messages: Record<string, string> = { sent: "Sent to a reviewer. Only you see it for now.", published: "Published. Every student can find it now.", interests: "Saved. The events that suit you come first.", removed: "Removed.", gone: "That one changed in the meantime, so nothing was done." };

// Owner: Aymane. Published events for everyone, the student's own first (docs/job-sourcing.md, "Events").
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ kind?: string; done?: string }> }) {
  const viewer = await requireViewer(), { kind: wanted, done } = await searchParams, kind = EventKind.safeParse(wanted).data;
  const [events, mine, interests, choice] = await Promise.all([listEvents(viewer), myEvents(viewer), getInterests(viewer), getPreferences(viewer)]);
  const today = new Date().toISOString().slice(0, 10), person = { interests, roleId: choice.pathId, cities: choice.preferences.cities };
  const hidden = events.filter((e) => mine.has(e.id) && mine.get(e.id)!.status !== "published"), open = forPerson(events.filter((e) => !hidden.includes(e)), person, today);
  const shown = open.filter(({ event }) => !kind || event.kind === kind), suited = shown.filter((row) => row.why.length), rest = shown.filter((row) => !row.why.length);
  const kinds = EventKind.options.filter((k) => open.some(({ event }) => event.kind === k));
  const card = ({ event, why }: (typeof shown)[number]) => <EventCard key={event.id} event={event} why={why} today={today}>
    {viewer.isReviewer && <details className="!block !no-underline"><summary className="flex min-h-11 cursor-pointer items-center underline">Take it down</summary><form action={reviewEventAction} className="pb-2"><input type="hidden" name="eventId" value={event.id} /><input type="hidden" name="reason" value="The event is over" /><Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Remove it for everyone</Button></form></details>}</EventCard>;
  return <>
    <PageHeader title="Events">Hackathons, contests and conferences in Morocco or online. We read each one on its organizer&apos;s page before it appears here.</PageHeader>
    {done && Object.hasOwn(messages, done) && <p role="status" className="mb-4">{messages[done]}</p>}
    <details className="rounded-lg border bg-card p-5" open={!interests.length || undefined}>
      <summary className="cursor-pointer font-medium">{interests.length ? `What you like: ${interests.map((t) => topics[t]).join(", ")}` : "What do you like? Events that match come first"}</summary>
      <form action={saveInterestsAction} className="mt-4 grid gap-4">
        <Choices legend="Topics" hint="Only you see this. Your career path already counts." small>{Object.entries(topics).map(([value, title]) => <Choice key={value} type="checkbox" name="interests" value={value} title={title} defaultChecked={interests.includes(value as never)} />)}</Choices>
        <Button type="submit" className="h-11 w-fit px-5">Save</Button>
      </form>
    </details>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
      <nav aria-label="Kinds of event" className="filters"><Link href="/events" aria-current={kind ? undefined : "page"}>All<small>{open.length}</small></Link>{kinds.map((k) => <Link key={k} href={`/events?kind=${k}`} aria-current={k === kind ? "page" : undefined}>{eventKinds[k]}<small>{open.filter(({ event }) => event.kind === k).length}</small></Link>)}</nav>
      <Button asChild variant="outline" className="h-11 px-5"><Link href="/events/new">Add an event</Link></Button>
    </div>
    {suited.length > 0 && <section aria-labelledby="suited" className="mt-8"><h2 id="suited" className="text-2xl font-semibold">For you</h2><ul className="events">{suited.map(card)}</ul></section>}
    {rest.length > 0 && <section aria-labelledby="rest" className="mt-8"><h2 id="rest" className="text-2xl font-semibold">{suited.length ? "More events" : "Coming up"}</h2><ul className="events">{rest.map(card)}</ul></section>}
    {!shown.length && <Note title="No event of this kind right now" href="/events/new" action="Add one you know">Seen one on LinkedIn or in a group? Paste its text and we fill in the form.</Note>}
    {hidden.length > 0 && <section id="yours" aria-labelledby="yours-title" className="mt-10 scroll-mt-5"><h2 id="yours-title" className="text-2xl font-semibold">Events you added</h2>
      <ul className="events">{hidden.map((event) => { const state = mine.get(event.id)!; return <EventCard key={event.id} event={event} why={[]} today={today}>
        <span className="!no-underline">{state.status === "waiting" ? "Waiting for a reviewer" : `Not shared${state.reason ? `: ${state.reason}` : ""}`}</span>
        <form action={removeEventAction}><input type="hidden" name="eventId" value={event.id} /><button className="min-h-11 underline">Remove</button></form></EventCard>; })}</ul></section>}
  </>;
}
