import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "@/components/stories/reportable-story";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { FormStoryBody, TeamStoryBody, didText } from "@/components/stories/form-story";
import { OpenRows } from "@/components/stories/open-rows";
import { SHOWN, StoryRow, StoryRows } from "@/components/stories/story-row";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { type FormStory, findings, formStories, surveyDay, surveyPeople } from "@/lib/survey";
import { allDemoStories } from "@/services/demo";
import { DemoMark, TeamMark } from "@/components/ui/marks";
import type { PublicStory } from "@/lib/contracts";
import { publishedStories } from "@/services/community";
import { collectedStories } from "@/services/collected";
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

const brief = (all: string[]) => all.slice(0, 2).join(", ") + (all.length > 2 ? ` +${all.length - 2}` : "");
/** What a closed row says about the story: what they were asked, and when that is missing, the next best thing. */
const factOf = (s: PublicStory): [string, string] | undefined => s.themes.length ? ["What came up:", brief(s.themes)] : s.advice ? ["Story:", s.advice] : s.applicationRoute ? ["How they applied:", s.applicationRoute] : undefined;
const toldFact = (s: FormStory): [string, string] | undefined => s.asked.length ? ["Asked about:", brief(s.asked)] : s.end ? ["How it went:", s.end] : undefined;

// Approved versions only, and a login only when its author shows it (ARCH-57). Reading and writing start from the same page.
export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ field?: string; kind?: string; story?: string }> }) {
  const viewer = await requireViewer();
  const [all, own, demo, team, { field, kind, story: result }] = await Promise.all([publishedStories(viewer), listMyExperiences(viewer), allDemoStories(viewer), collectedStories(viewer), searchParams]);
  const authors = await storyAuthors(viewer, all.map((s) => s.id));
  const mine = own.filter((e) => e.story.label || !e.startedWork);
  const wanted = (s: { field: string | null; kind: string }) => (!field || s.field === field) && (!kind || s.kind === kind);
  const stories = all.filter(wanted), told = formStories.filter(wanted), collected = team.filter(wanted), examples = demo.stories.filter(wanted);
  const finding = ({ said: [some, of], text }: (typeof findings)[number]) => <li key={text}><strong>{some} of {of}</strong><span>{text}</span></li>;
  const select = "ml-2 rounded border bg-background p-2";
  return <>
    <PageHeader title="Student stories" action={<Button asChild className="h-11 px-5"><Link href="/stories/new">Tell a story</Link></Button>}>
      How other students got in and what interviews asked. A reviewer reads every story first.
    </PageHeader>
    {result && messages[result] && <p role="status" className="mb-6">{messages[result]}</p>}
    {mine.length > 0 && <details className="more mb-6" open={Boolean(result) || mine.length < 3}>
      <summary><h2 className="text-lg font-semibold">My stories ({mine.length})</h2></summary>
      <ul className="divide-y border-y">{mine.map((e) => <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4">
        <div className="min-w-0 basis-full"><strong className="break-words">{e.companyName}</strong>{e.toldBy !== "me" && <span className="ml-2 text-sm text-muted-foreground">{toldText[e.toldBy]}</span>}<p className="text-sm text-muted-foreground">{e.story.label ?? "No story written yet."}</p></div>
        <Link href={`/stories/${e.id}`} className="inline-flex min-h-11 items-center underline" aria-label={`${e.story.label ? "Change" : "Write"} the story about ${e.companyName}`}>{e.story.label ? "Change" : "Write it"}</Link>
        {e.story.showsLogin && e.story.canWithdraw && <form action={hideLoginAction}><input type="hidden" name="experienceId" value={e.id} /><button className="min-h-11 underline" aria-label={`Hide my login on the story about ${e.companyName}`}>Hide my login</button></form>}
        {e.story.canWithdraw && <form action={withdrawStoryAction}><input type="hidden" name="experienceId" value={e.id} /><button className="min-h-11 underline" aria-label={`Withdraw the story about ${e.companyName}`}>Withdraw</button></form>}
        {!e.startedWork && !e.story.canWithdraw && <form action={deleteExperienceAction}><input type="hidden" name="experienceId" value={e.id} /><input type="hidden" name="from" value="stories" /><details><summary className="min-h-11 cursor-pointer py-2.5 underline" aria-label={`Delete the story about ${e.companyName}`}>Delete</summary><button className="min-h-11 underline">Delete for good, you can&apos;t undo it</button></details></form>}
      </li>)}</ul>
    </details>}
    <FilterForm action="/stories" values={{ field: field ?? "", kind: kind ?? "" }} className="sorting story-filters">
      <label>Field<select name="field" defaultValue={field ?? ""} className={select}><option value="">All fields</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>About<select name="kind" defaultValue={kind ?? ""} className={select}><option value="">Everything</option><option value="application">Applying and interviews</option><option value="work">Working there</option></select></label>
      {(field || kind) && <Link href="/stories" scroll={false} className="inline-flex min-h-11 items-center text-primary underline">Clear<Pending /></Link>}
    </FilterForm>
    {!stories.length && !told.length && !collected.length && !examples.length && <Note title="No story matches these filters" href="/stories" action="Show all stories" />}
    {stories.length > 0 && <RefreshOnReturn />}
    <OpenRows>
      {stories.length > 0 && <StoryRows>{stories.map((s) => <StoryRow key={s.id} id={`story-${s.id}`} company={s.companyName} companyId={s.companyId} fact={factOf(s)}
        about={<>{s.isFictional && <DemoMark />}{[didText[s.kind], fieldLabels[s.field], s.engagement, s.year, toldText[s.toldBy]].filter(Boolean).join(" · ")}</>}>
        <StoryBy toldBy={s.toldBy} author={authors.get(s.id)} />
        <ReportableStory id={s.id}><StoryText story={s} /></ReportableStory>
      </StoryRow>)}</StoryRows>}
      {collected.length > 0 && <section aria-labelledby="team" className="mt-6">
        <h2 id="team" className="scroll-mt-5 text-xl font-semibold">{collected.length} collected by our team</h2>
        <p className="mt-1 text-sm text-muted-foreground">From friends who agreed, and from pages their authors published. Is one yours? Tell us and we take it down.</p>
        <StoryRows first={3}>{collected.map((s) => <StoryRow key={s.id} id={s.id} company={s.where} companyId={s.companyId} about={<><TeamMark />{didText[s.kind]} · {s.role}</>} fact={toldFact(s)}><TeamStoryBody story={s} /></StoryRow>)}</StoryRows>
      </section>}
      {told.length > 0 && <section aria-labelledby="form" className="mt-6">
        <h2 id="form" className="scroll-mt-5 text-xl font-semibold">{told.length} from our student form</h2>
        <p className="mt-1 text-sm text-muted-foreground">Without names. We leave out the year and the city too.</p>
        <StoryRows first={Math.max(3, SHOWN - stories.length)}>{told.map((s) => <StoryRow key={s.id} id={s.id} company={s.where} companyId={s.companyId} about={`${didText[s.kind]} · ${s.role}`} fact={toldFact(s)}><FormStoryBody story={s} /></StoryRow>)}</StoryRows>
      </section>}
      {examples.length > 0 && <section aria-labelledby="examples" className="mt-8">
        <h2 id="examples" className="scroll-mt-5 text-xl font-semibold">Example stories <DemoMark /></h2>
        <p className="mt-1 text-sm text-muted-foreground">Made up, to show what a shared story looks like. They are in no number on this page.</p>
        <StoryRows first={3}>{examples.map((s) => <StoryRow key={s.id} id={`story-${s.id}`} company={s.companyName} companyId={s.companyId} fact={factOf(s)}
          about={<><DemoMark />{[didText[s.kind], fieldLabels[s.field], s.engagement, s.year].join(" · ")}</>}>
          <StoryBy author={demo.authors.get(s.id)} /><StoryText story={s} />
        </StoryRow>)}</StoryRows>
      </section>}
    </OpenRows>
    <section aria-labelledby="findings" className="mt-10">
      <h2 id="findings" className="text-xl font-semibold">What {surveyPeople} students told us</h2>
      <ul className="findings">{findings.map(finding)}</ul>
      <p className="mt-2 text-sm text-muted-foreground">From our student form, {day(surveyDay)}. We quote only students who agreed. If one answer is yours and you changed your mind, write to us where you got the form and we remove it.</p>
    </section>
    {(stories.length > 0 || told.length > 0 || collected.length > 0) && <p className="mt-6 text-sm text-muted-foreground">Each story is one person&apos;s experience, or what they heard when it says so. It is not an employer requirement.</p>}
  </>;
}
