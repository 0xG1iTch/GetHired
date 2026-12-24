import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { fieldLabels, periodText } from "@/lib/experience";
import { listMyExperiences } from "@/services/experiences";
import { requireViewer } from "@/app/(app)/viewer";
import { deleteExperienceAction, setCountedAction } from "@/app/(app)/experiences/actions";
import { identity } from "@/services/identity";
import { myPublicProfile } from "@/services/public-profile";
import { setChoiceAction } from "./actions";

export const metadata: Metadata = { title: "My experiences" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const storyMessages: Record<string, string> = {
  kept: "Saved. Only you can see it.",
  deleted: "Experience deleted, with its story and its place in the count.",
  closed: "Nothing changed. Open your public profile first, then switch it on.",
};

// Owner: Aymane. Y2 records, Y3 consent switch, Y4 stories.
export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<{ story?: string }> }) {
  const viewer = await requireViewer();
  const [all, { story: result }, profile, connections] = await Promise.all([listMyExperiences(viewer), searchParams, myPublicProfile(viewer), identity.listConnections(viewer)]);
  const experiences = all.filter((e) => e.startedWork); // a place where they only applied belongs to its story
  const refused = all.filter((e) => e.toldBy === "me" && e.kind === "application" && e.outcome === "rejected" && !e.companyFictional);
  const login = connections.find((c) => c.provider === "42" && c.status === "connected")?.login, noContact = !profile.shows.some((part) => ["42", "linkedin", "github", "website"].includes(part));
  const publicProfile = (text: string) => <Link href="/settings/profile/public" className="underline">{text}</Link>;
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
            {e.startedWork && !e.companyFictional && (
              <form action={setCountedAction} className="mt-3 flex flex-col items-start gap-2">
                <input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="what" value="history" />
                <Button type="submit" role="switch" aria-checked={e.historyConsent} aria-describedby={`history-${e.id}`} name="enabled"
                  value={String(!e.historyConsent)} variant={e.historyConsent ? "default" : "outline"} className="h-11 px-4">
                  Show when and what type at {e.companyName}: {e.historyConsent ? "on" : "off"}
                </Button>
                <p id={`history-${e.id}`} className="text-sm text-muted-foreground">Its page then shows the years 1337 students started there, and if they came as interns or in a job. Each one appears only when 3 of them share it, never with a name or a number.</p>
              </form>
            )}
            {e.startedWork && !e.companyFictional && (
              <form action={setChoiceAction} className="mt-3 flex flex-col items-start gap-2">
                <input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="what" value="ask" />
                {login && (profile.isOpen || e.openToQuestions) ? <Button type="submit" role="switch" aria-checked={e.openToQuestions} aria-describedby={`ask-${e.id}`} name="enabled"
                  value={String(!e.openToQuestions)} variant={e.openToQuestions ? "default" : "outline"} className="h-auto min-h-11 max-w-full whitespace-normal px-4 py-2 text-left">
                  Students can ask me about {e.companyName}: {e.openToQuestions ? "on" : "off"}
                </Button> : <p className="font-medium">Students can ask me about {e.companyName}: off</p>}
                <p id={`ask-${e.id}`} className="text-sm text-muted-foreground">
                  {!login ? <>This shows your 42 login, so <Link href="/settings/connections" className="underline">connect your 42 account</Link> first.</>
                    : !profile.isOpen && !e.openToQuestions ? <>Your public profile is closed, and students reach you through it. {publicProfile("Open it first")}, then switch this on.</>
                    : <>Signed-in students who look at {e.companyName} or its offers then see: your 42 login <strong>{login}</strong>, <strong>{fieldLabels[e.field]}, {e.engagement}</strong>, and a link to your public profile with the contact links you ticked there. Not your job title or dates. GetHired has no private messages. Turn it off any time, and you leave the list at once.
                      {!profile.isOpen ? <> Nobody sees you now: your public profile is closed. {publicProfile("Open it")}.</> : noContact && <> Your profile shows no contact link yet. {publicProfile("Tick one")}, so they can reach you.</>}
                      {!e.companyReviewed && " It starts once the company is reviewed."}</>}
                </p>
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
      {refused.length > 0 && <section aria-labelledby="refused" className="mt-10">
        <h2 id="refused" className="text-2xl font-semibold">Places that refused you</h2>
        <p className="mt-1 text-muted-foreground">Only you see this list. One choice for each place, off until you turn it on.</p>
        <ul className="mt-4 divide-y border-y">{refused.map((e) => <li key={e.id} className="py-5">
          <h3 className="text-lg font-semibold break-words">{e.roleTitle}, {e.companyName}</h3><p>{e.engagement === "job" ? "Job" : "Internship"}, {fieldLabels[e.field]}, {e.year}</p>
          <form action={setChoiceAction} className="mt-3 flex flex-col items-start gap-2">
            <input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="what" value="refused" />
            <Button type="submit" role="switch" aria-checked={e.refusedSkillsConsent} aria-describedby={`refused-${e.id}`} name="enabled"
              value={String(!e.refusedSkillsConsent)} variant={e.refusedSkillsConsent ? "default" : "outline"} className="h-auto min-h-11 max-w-full whitespace-normal px-4 py-2 text-left">
              Compare my skills after a refusal at {e.companyName}: {e.refusedSkillsConsent ? "on" : "off"}
            </Button>
            <p id={`refused-${e.id}`} className="text-sm text-muted-foreground">Uses the skills you confirmed and the fact that {e.companyName} refused you. Its page can then show students, you included, which skills hired students showed and refused applicants didn&apos;t. A skill appears only when at least 3 hired students showed it and at least 3 refused ones didn&apos;t, never with a name or a number. It covers the last 3 years, and is separate from your other choices. Turn it off any time.
              {!login && <> Only 1337 students count, so <Link href="/settings/connections" className="underline">connect your 42 account</Link> first.</>}</p>
          </form></li>)}</ul>
      </section>}
    </>
  );
}
