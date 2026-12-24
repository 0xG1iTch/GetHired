"use client";
import { useActionState } from "react";
import { reportStoryAction } from "@/app/(app)/experiences/story-actions";
import { Button } from "@/components/ui/button";
import { reportReasons } from "@/lib/story";
import "./stories.css";

/** Any signed-in reader can report a story, and stops seeing it at once (UX-28). */
export function ReportableStory({ id, children }: { id: string; children: React.ReactNode }) {
  const [state, action, pending] = useActionState(reportStoryAction, null);
  if (state?.hidden) return <p role="status" className="story-gone mt-2">{state.hidden}</p>;
  return (
    <>
      {children}
      <details className="mt-2 text-sm">
        <summary className="w-fit cursor-pointer py-2 underline">Report this story</summary>
        <form action={action} className="story-report flex flex-wrap items-end gap-3 pt-2">
          <input type="hidden" name="versionId" value={id} />
          <label className="max-w-full min-w-0">What is wrong?
            <select name="reason" required defaultValue="" className="mt-1 block rounded-md border bg-background p-3">
              <option value="" disabled>Choose a reason</option>
              {reportReasons.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <Button type="submit" variant="outline" className="h-11 px-4" disabled={pending}>{pending ? "Sending…" : "Report and hide"}</Button>
          {state?.message && <p role="alert" className="w-full">{state.message}</p>}
        </form>
      </details>
    </>
  );
}
