import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "@/components/stories/reportable-story";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { FormStoryCard } from "@/components/stories/form-story";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { findings, formStories, surveyDay, surveyPeople } from "@/lib/survey";
import { publishedStories } from "@/services/community";
import { listMyExperiences } from "@/services/experiences";
import { storyAuthors } from "@/services/stories";
import { StoryBy } from "@/components/stories/story-by";
import { toldText } from "@/lib/story";
import { deleteExperienceAction } from "../experiences/actions";
import { hideLoginAction, withdrawStoryAction } from "../experiences/story-actions";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Student stories" };

const messages: Record<string, string> = {
  kept: "Saved. Only you can read it, and you can share it later.",
  sent: "Story sent. A reviewer reads it before other students do.",
  withdrawn: "Story withdrawn. It is gone for every reader, and so is any practice tip that used it.",
  hidden: "Your login is hidden. The story is now anonymous.",
  deleted: "Deleted for good.",
};

// Approved versions only, and a login only when its author shows it (ARCH-57). Reading and writing start from the same page.
export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ field?: string; kind?: string; story?: string }> }) {
  const viewer = await requireViewer();
  const [all, own, { field, kind, story: result }] = await Promise.all([publishedStories(viewer), listMyExperiences(viewer), searchParams]);
  const authors = await storyAuthors(viewer, all.map((s) => s.id));
  const mine = own.filter((e) => e.story.label || !e.startedWork);
  const wanted = (s: { field: string | null; kind: string }) => (!field || s.field === field) && (!kind || s.kind === kind);
  const stories = all.filter(wanted), told = formStories.filter(wanted);
  const finding = ({ said: [some, of], text }: (typeof findings)[number]) => <li key={text}><strong>{some} of {of}</strong><span>{text}</span></li>;
  const select = "ml-2 rounded border bg-background p-2";
  return <>
    <PageHeader title="Student stories" action={<Button asChild className="h-11 px-5"><Link href="/stories/new">Tell a story</Link></Button>}>
      How other students got in and what interviews asked. A reviewer reads every story first.
    </PageHeader>
    {result && messages[result] && <p role="status" className="mb-6">{messages[result]}</p>}
    {mine.length > 0 && <section aria-labelledby="mine" className="mb-10">
      <h2 id="mine" className="text-lg font-semibold">My stories</h2>
      <ul className="mt-3 divide-y border-y">{mine.map((e) => <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4">
        <div className="min-w-0 basis-full"><strong className="break-words">{e.companyName}</strong>{e.toldBy !== "me" && <span className="ml-2 text-sm text-muted-foreground">{toldText[e.toldBy]}</span>}<p className="text-sm text-muted-foreground">{e.story.label ?? "No story written yet."}</p></div>
        <Link href={`/stories/${e.id}`} className="inline-flex min-h-11 items-center underline" aria-label={`${e.story.label ? "Change" : "Write"} the story about ${e.companyName}`}>{e.story.label ? "Change" : "Write it"}</Link>
        {e.story.showsLogin && e.story.canWithdraw && <form action={hideLoginAction}><input type="hidden" name="experienceId" value={e.id} /><button className="min-h-11 underline" aria-label={`Hide my login on the story about ${e.companyName}`}>Hide my login</button></form>}
        {e.story.canWithdraw && <form action={withdrawStoryAction}><input type="hidden" name="experienceId" value={e.id} /><button className="min-h-11 underline" aria-label={`Withdraw the story about ${e.companyName}`}>Withdraw</button></form>}
        {!e.startedWork && !e.story.canWithdraw && <form action={deleteExperienceAction}><input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="from" value="stories" /><details><summary className="min-h-11 cursor-pointer py-2.5 underline" aria-label={`Delete the story about ${e.companyName}`}>Delete</summary><button className="min-h-11 underline">Delete for good, you can&apos;t undo it</button></details></form>}
      </li>)}</ul>
    </section>}
    <FilterForm action="/stories" values={{ field: field ?? "", kind: kind ?? "" }} className="sorting">
      <label>Field<select name="field" defaultValue={field ?? ""} className={select}><option value="">All fields</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>About<select name="kind" defaultValue={kind ?? ""} className={select}><option value="">Everything</option><option value="application">Applying and interviews</option><option value="work">Working there</option></select></label>
      {(field || kind) && <Link href="/stories" scroll={false} className="inline-flex min-h-11 items-center text-primary underline">Clear<Pending /></Link>}
    </FilterForm>
    {!stories.length && !told.length && <Note title="No story matches these filters" href="/stories" action="Show all stories" />}
    {stories.length > 0 && <RefreshOnReturn />}
    <ul className="mt-6 grid gap-5 empty:hidden">{stories.map((s) => <li key={s.id} id={`story-${s.id}`} className="boxed scroll-mt-5 rounded-lg border p-5">
      <h3 className="flex items-center gap-3 text-lg font-semibold"><CompanyLogo name={s.companyName} logo={logoOf(s.companyId)} size="sm" /><Link href={`/companies/${encodeURIComponent(s.companyId)}`} className="inline-block min-h-6 underline underline-offset-4">{s.companyName}</Link></h3>
      <p className="text-sm text-muted-foreground">{s.isFictional && "Fictional example · "}{s.kind === "work" ? "Worked there" : "Applied"} · {fieldLabels[s.field]} · {s.engagement} · {s.year}</p>
      <StoryBy toldBy={s.toldBy} author={authors.get(s.id)} />
      <ReportableStory id={s.id}><StoryText story={s} /></ReportableStory>
    </li>)}</ul>
    {told.length > 0 && <section aria-labelledby="form" className="mt-6">
      <h2 id="form" className="text-2xl font-semibold">{told.length} from our student form</h2>
      <p className="mt-1 text-sm text-muted-foreground">Without names. We leave out the year and the city too.</p>
      <ul className="mt-4 grid gap-4">{told.map((s) => <li key={s.id} id={s.id} className="boxed scroll-mt-5 rounded-lg border p-5"><FormStoryCard story={s} linked /></li>)}</ul>
    </section>}
    <section aria-labelledby="findings" className="mt-12">
      <h2 id="findings" className="text-2xl font-semibold">What {surveyPeople} students told us</h2>
      <ul className="findings">{findings.map(finding)}</ul>
      <p className="mt-2 text-sm text-muted-foreground">From our student form, {day(surveyDay)}. We quote only students who agreed. If one answer is yours and you changed your mind, write to us where you got the form and we remove it.</p>
    </section>
    {(stories.length > 0 || told.length > 0) && <p className="mt-6 text-sm text-muted-foreground">Each story is one person&apos;s experience, or what they heard when it says so. It is not an employer requirement.</p>}
  </>;
}
