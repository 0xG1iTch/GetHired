import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { day } from "@/lib/day";
import { feedbackKinds, feedbackStatus } from "@/lib/usage";
import { myFeedback } from "@/services/feedback";
import { requireViewer } from "../viewer";
import { deleteFeedbackAction } from "./actions";
import { FeedbackForm } from "./form";

export const metadata: Metadata = { title: "Send feedback" };

// UX-96. A student reads what became of what they sent, and can take it back.
export default async function FeedbackPage() {
  const viewer = await requireViewer(), sent = await myFeedback(viewer);
  return <>
    <PageHeader title="Send feedback">Tell us what doesn&apos;t work, what is missing or what you like.</PageHeader>
    <FeedbackForm />
    {sent.length > 0 && <section aria-labelledby="sent" className="mt-10">
      <h2 id="sent" className="text-xl font-semibold">What you sent</h2>
      <ul className="mt-2 divide-y border-y">{sent.map((f) => <li key={f.id} className="py-4">
        <p className="text-sm text-muted-foreground">{feedbackKinds[f.kind]} · {day(f.created_at.slice(0, 10))}</p>
        <p className="whitespace-pre-line break-words">{f.body}</p>
        <p className="mt-1"><strong>{feedbackStatus[f.status]}</strong> {f.answer}</p>
        <form action={deleteFeedbackAction}><input type="hidden" name="id" value={f.id} /><button className="min-h-11 underline underline-offset-4" aria-label={`Delete your feedback from ${day(f.created_at.slice(0, 10))}`}>Delete</button></form>
      </li>)}</ul>
    </section>}
    <p className="mt-8 text-sm text-muted-foreground">To report a story, a question or an answer, use Report under it: it is hidden at once. We also count how the app is used, without who. <Link href="/privacy" className="underline">Your data</Link></p>
  </>;
}
