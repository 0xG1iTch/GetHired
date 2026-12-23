"use client";
import { useActionState } from "react";
import { practiceAction } from "@/app/(app)/opportunities/practice-action";
import { Button } from "@/components/ui/button";

/** Shows the template (children) until the student asks the AI. `approvedIds` are the stories published right now. */
export function PracticeCard({ jobId, approvedIds, children }: { jobId: string; approvedIds: string[]; children: React.ReactNode }) {
  const [state, action, pending] = useActionState(practiceAction, null);
  const result = state && "practice" in state ? state : null;
  // A story withdrawn after the AI read it takes the suggestion with it (UX-E11).
  const removed = result?.ai && !result.basedOn.every((id) => approvedIds.includes(id));
  const personal = result?.ai && !removed ? result.practice : null;
  const note = state && "error" in state ? state.error : removed ? "A story behind the AI suggestion is no longer published, so this is the standard one." : result?.note;
  return (
    <>
      <div aria-live="polite" className="mt-3 grid gap-2">
        {personal ? <>
          <p>{personal.action}</p>
          <p>{personal.why}</p>
          <p className="text-sm text-muted-foreground">Written by AI from this listing{personal.sources.some((s) => s.kind === "story") ? " and:" : "."}</p>
          {personal.sources.filter((s) => s.kind === "story").map((s) => (
            <a key={s.id} className="w-fit text-primary underline" href={`#story-${encodeURIComponent(s.id)}`}>Read the approved story</a>
          ))}
        </> : children}
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <form action={action} className="mt-4">
        <input type="hidden" name="jobId" value={jobId} />
        <Button type="submit" variant="outline" className="h-11 px-4" disabled={pending}>
          {pending ? "Writing…" : personal ? "Write another one" : "Make it personal with AI"}
        </Button>
        <p className="mt-2 text-sm text-muted-foreground">Uses one of your AI questions for today.</p>
      </form>
    </>
  );
}
