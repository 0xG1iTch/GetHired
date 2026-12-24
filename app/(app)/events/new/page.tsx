import type { Metadata } from "next";
import { EventForm } from "@/components/events/event-form";
import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { listEvents } from "@/services/events";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Add an event" };

export default async function AddEventPage() {
  const viewer = await requireViewer();
  return <>
    <BackLink href="/events" label="Events" />
    <PageHeader title="Add an event">Found a hackathon, a contest, a meetup or a talk? Add it to see it with your other events and put it in your calendar.</PageHeader>
    <EventForm events={await listEvents(viewer)} reviewer={viewer.isReviewer} />
  </>;
}
