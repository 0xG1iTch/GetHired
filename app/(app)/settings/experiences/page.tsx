import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { fieldLabels, periodText } from "@/lib/experience";
import { listMyExperiences } from "@/services/experiences";
import { requireViewer } from "@/app/(app)/viewer";
import { deleteExperienceAction, setCountedAction } from "@/app/(app)/experiences/actions";

export const metadata: Metadata = { title: "My experiences" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const storyMessages: Record<string, string> = {
  kept: "Saved. Only you can see it.",
  deleted: "Experience deleted, with its story and its place in the count.",
};

// Owner: Aymane. Y2 records, Y3 consent switch, Y4 stories.
export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<{ story?: string }> }) {
  const viewer = await requireViewer();
  const [all, { story: result }] = await Promise.all([listMyExperiences(viewer), searchParams]);
  const experiences = all.filter((e) => e.startedWork); // a place where they only applied belongs to its story
  return (
    <>
      <PageHeader title="My experiences">Places you worked: internships, jobs, freelance. <Link href="/cv" className="text-primary underline underline-offset-4">Your CV can fill them in</Link>. Only you can see this page.</PageHeader>
      {result && storyMessages[result] && <p role="status" className="mb-4">{storyMessages[result]}</p>}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Button asChild size="lg" className="h-11 px-5"><Link href="/stories/new">Tell a story</Link></Button>
      </div>
      {!experiences.length && <Note title="Nothing saved yet">Add a place you worked. It stays private. Only applied or interviewed somewhere? <Link href="/stories/new" className="text-primary underline">Share it as a story</Link>.</Note>}
      <ul className="divide-y border-y empty:hidden">
        {experiences.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 py-5">
            {e.companyFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo company</p>}
            <h2 className="text-xl font-semibold break-words">{e.roleTitle}, {e.companyName}</h2>
            <p>{e.engagement === "job" ? "Job" : "Internship"}, {fieldLabels[e.field]}, {periodText(e)}</p>
            <p className="text-muted-foreground">
              {e.currentlyWorking ? "Working there now" : "Worked there"}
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
                  {!e.companyFictional && !viewer.has42 && <> Only 1337 students count, so <Link href="/settings/connections" className="underline">connect your 42 account</Link> first.</>}
                </p>
              </form>
            )}
            {e.startedWork && !e.companyFictional && (
              <form action={setCountedAction} className="mt-3 flex flex-col items-start gap-2">
                <input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="what" value="skills" />
                <Button type="submit" role="switch" aria-checked={e.skillsConsent} aria-describedby={`skills-${e.id}`} name="enabled"
                  value={String(!e.skillsConsent)} variant={e.skillsConsent ? "default" : "outline"} className="h-11 px-4">
                  Use my skills for {e.companyName}: {e.skillsConsent ? "on" : "off"}
                </Button>
                <p id={`skills-${e.id}`} className="text-sm text-muted-foreground">Its page then shows what hired students have in common, next to what you still miss. A skill appears only when 3 of them confirmed it, never with a name or a number.</p>
              </form>
            )}
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              {e.story.label && <span>{e.story.label}</span>}
              <Link href={`/stories/${e.id}`} className="text-primary underline" aria-label={`${e.story.label ? "Open the story" : "Share a story about it"}, ${e.companyName}`}>
                {e.story.label ? "Open the story" : "Share a story about it"}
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
