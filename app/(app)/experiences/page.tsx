import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { fieldLabels, outcomeLabels } from "@/lib/experience";
import { listCompaniesToReview } from "@/services/companies";
import { listMyExperiences } from "@/services/experiences";
import { listStoriesToReview } from "@/services/stories";
import { requireViewer } from "../viewer";
import { deleteExperienceAction, setCountedAction } from "./actions";

export const metadata: Metadata = { title: "My experiences" };

const storyMessages: Record<string, string> = {
  sent: "Story sent. A reviewer reads it before anyone else can.",
  deleted: "Experience deleted, with its story and its place in the count.",
  withdrawn: "Story withdrawn. It is gone for every reader, and so is any practice tip that used it.",
};

// Owner: Aymane. Y2 records, Y3 consent switch, Y4 stories.
export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<{ story?: string }> }) {
  const viewer = await requireViewer();
  const [experiences, { story: result }, waiting] = await Promise.all([listMyExperiences(viewer), searchParams,
    viewer.isReviewer ? Promise.all([listStoriesToReview(viewer), listCompaniesToReview(viewer)]) : []]);
  return (
    <>
      <PageHeader title="My experiences">Your interviews, internships and jobs. Only you can see this page.</PageHeader>
      {result && storyMessages[result] && <p role="status" className="mb-4">{storyMessages[result]}</p>}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Button asChild size="lg" className="h-11 px-5"><Link href="/experiences/new">Add an experience</Link></Button>
        {viewer.isReviewer && <Link href="/review" className="text-primary underline">Review ({waiting.flat().length} waiting)</Link>}
      </div>
      {!experiences.length && <p className="rounded-lg border p-6">Nothing saved yet. Adding one is optional.</p>}
      <ul className="divide-y border-y empty:hidden">
        {experiences.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 py-5">
            {e.companyFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo company</p>}
            <h2 className="text-xl font-semibold break-words">{e.roleTitle}, {e.companyName}</h2>
            <p>{e.engagement === "job" ? "Job" : "Internship"}, {fieldLabels[e.field]}, {e.year}</p>
            <p className="text-muted-foreground">
              {e.kind === "work"
                ? e.currentlyWorking ? "Working there now" : "Worked there"
                : `Application. Reached: ${e.stageReached}. ${outcomeLabels[e.outcome]}.`}
            </p>
            {!e.companyReviewed && <p className="text-sm text-muted-foreground">New company, not reviewed yet. Only you see it.</p>}
            {e.startedWork && (
              <form action={setCountedAction} className="mt-3 flex flex-col items-start gap-2">
                <input type="hidden" name="experienceId" value={e.id} />
                <Button type="submit" role="switch" aria-checked={e.aggregateConsent} aria-describedby={`counted-${e.id}`} name="enabled"
                  value={String(!e.aggregateConsent)} variant={e.aggregateConsent ? "default" : "outline"} className="h-11 px-4">
                  Count me at {e.companyName}: {e.aggregateConsent ? "on" : "off"}
                </Button>
                <p id={`counted-${e.id}`} className="text-sm text-muted-foreground">
                  {e.companyFictional
                    ? "Demo company: this adds you to its fictional group, on your own screen only. It never enters a real count."
                    : `Adds 1 to "from 1337 worked here", never your name. It covers the last 3 years and stays hidden while the group is small. Turn it off any time.${e.companyReviewed ? "" : " Counting starts once the company is reviewed."}`}
                  {!e.companyFictional && !viewer.has42 && <> Only 1337 students count, so <Link href="/connections" className="underline">connect your 42 account</Link> first.</>}
                </p>
              </form>
            )}
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              {e.story.label && <span>{e.story.label}</span>}
              <Link href={`/experiences/${e.id}/story`} className="text-primary underline" aria-label={`${e.story.label ? "Open the story" : "Help the next student: share your story"}, ${e.companyName}`}>
                {e.story.label ? "Open the story" : "Help the next student: share your story"}
              </Link>
            </p>
            <details className="text-sm">
              <summary className="w-fit cursor-pointer py-2 underline" aria-label={`Delete ${e.roleTitle}, ${e.companyName}`}>Delete</summary>
              <form action={deleteExperienceAction} className="flex flex-col items-start gap-3 pt-2">
                <input type="hidden" name="experienceId" value={e.id} />
                <p>This removes the record, your place in the count and your story. You can&apos;t undo it.</p>
                <Button type="submit" variant="outline" className="h-11 px-4">Delete for good</Button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
