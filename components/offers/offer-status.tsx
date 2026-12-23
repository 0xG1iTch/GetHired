import { changeOfferAction } from "@/app/(app)/opportunities/actions";
import { reviewOfferAction } from "@/app/(app)/review/actions";
import { Button } from "@/components/ui/button";
import { offerRefusals, type Submission } from "@/lib/offers";

const text: Record<Submission["status"], [string, string]> = {
  private: ["Only you see this offer", "You added it. You can track it and prepare for it like any other offer."],
  waiting: ["Waiting for a reviewer", "Only you and the reviewers see it for now. Reviewers check the link, the facts and the company name."],
  refused: ["Not shared", "It stays in your own list, so you can still track it."],
  published: ["Shared with 1337 students", "You added this offer. Nobody sees that it came from you."],
};

/** Shown on the role page to the student who added the offer, and to nobody else. */
export function OfferStatus({ jobId, submission }: { jobId: string; submission: Submission }) {
  const [title, about] = text[submission.status];
  return (
    <section className="note" aria-label="Your offer">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted-foreground">{submission.reason && `The reviewer's reason: ${submission.reason}. `}{about}</p>
      {submission.status !== "published" && <form action={changeOfferAction} className="mt-3 flex flex-wrap gap-3">
        <input type="hidden" name="jobId" value={jobId} />
        {submission.status !== "waiting" && <Button type="submit" name="change" value="share" variant="outline" className="h-11 px-4">{submission.status === "refused" ? "Send it again" : "Share with 1337 students"}</Button>}
        <details><summary className="flex min-h-11 w-fit cursor-pointer items-center underline">Delete</summary>
          <p className="py-2">This also removes it from your applications. You can&apos;t undo it.</p>
          <Button type="submit" name="change" value="delete" variant="outline" className="h-11 px-4">Delete for good</Button></details>
      </form>}
    </section>
  );
}

export function RefuseOffer({ jobId, label }: { jobId: string; label: string }) {
  return (
    <form action={reviewOfferAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="jobId" value={jobId} />
      <label>Reason the student reads
        <select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3">
          <option value="" disabled>Choose a reason</option>{offerRefusals.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">{label}</Button>
    </form>
  );
}
