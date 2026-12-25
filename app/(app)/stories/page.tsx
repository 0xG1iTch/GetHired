import type { Metadata } from "next";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "@/components/stories/reportable-story";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { FormStoryBody, TeamStoryBody, didText } from "@/components/stories/form-story";
import { OpenRows } from "@/components/stories/open-rows";
import { StoryRow, StoryRows } from "@/components/stories/story-row";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { type ListedStory, filterStories, kinds, oneOf, origins, storySorts } from "@/lib/story-filter";
import { type FormStory, formStories } from "@/lib/survey";
import { allDemoStories } from "@/services/demo";
import { DemoMark, FormMark, StudentMark, TeamMark } from "@/components/ui/marks";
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
export default async function StoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireViewer();
  const [all, own, demo, team, params] = await Promise.all([publishedStories(viewer), listMyExperiences(viewer), allDemoStories(viewer), collectedStories(viewer), searchParams]);
  const authors = await storyAuthors(viewer, all.map((s) => s.id));
  const mine = own.filter((e) => e.story.label || !e.startedWork);
  const result = typeof params.story === "string" ? params.story : "";
  const chosen = { q: typeof params.q === "string" ? params.q.trim().slice(0, 80) : "", field: oneOf(fieldLabels, params.field), kind: oneOf(kinds, params.kind), from: oneOf(origins, params.from), sort: oneOf(storySorts, params.sort) || "recommended" as const };
  const { q, field, kind, from, sort } = chosen;
  const publishedText = (s: PublicStory) => [fieldLabels[s.field], s.engagement, s.applicationRoute, ...s.stages, s.assessmentFormat, ...s.themes, s.advice].filter(Boolean).join(" ");
  const toldWords = (s: FormStory) => [s.role, s.route, ...s.steps, ...s.asked, s.end, s.quote, s.advice].filter(Boolean).join(" ");
  const listed: (ListedStory & { row: React.ReactElement })[] = [
    ...all.map((s) => ({ origin: s.isFictional ? "demo" as const : "student" as const, kind: s.kind, field: s.field, company: s.companyName, year: s.year, text: publishedText(s),
      row: <StoryRow key={s.id} id={`story-${s.id}`} company={s.companyName} companyId={s.companyId} fact={factOf(s)}
        about={<>{s.isFictional ? <DemoMark /> : <StudentMark />}{[didText[s.kind], fieldLabels[s.field], s.engagement, s.year, toldText[s.toldBy]].filter(Boolean).join(" · ")}</>}>
        <StoryBy toldBy={s.toldBy} author={authors.get(s.id)} />
        <ReportableStory id={s.id}><StoryText story={s} /></ReportableStory>
      </StoryRow> })),
    ...team.map((s) => ({ origin: "team" as const, kind: s.kind, field: s.field, company: s.where, year: s.year, text: toldWords(s),
      row: <StoryRow key={s.id} id={s.id} company={s.where} companyId={s.companyId} about={<><TeamMark />{didText[s.kind]} · {s.role}</>} fact={toldFact(s)}><TeamStoryBody story={s} /></StoryRow> })),
    ...formStories.map((s) => ({ origin: "form" as const, kind: s.kind, field: s.field, company: s.where, year: null, text: toldWords(s),
      row: <StoryRow key={s.id} id={s.id} company={s.where} companyId={s.companyId} about={<><FormMark />{didText[s.kind]} · {s.role}</>} fact={toldFact(s)}><FormStoryBody story={s} /></StoryRow> })),
    ...demo.stories.map((s) => ({ origin: "demo" as const, kind: s.kind, field: s.field, company: s.companyName, year: s.year, text: publishedText(s),
      row: <StoryRow key={s.id} id={`story-${s.id}`} company={s.companyName} companyId={s.companyId} fact={factOf(s)}
        about={<><DemoMark />{[didText[s.kind], fieldLabels[s.field], s.engagement, s.year].join(" · ")}</>}>
        <p className="text-sm text-muted-foreground">Made up, to show what a shared story looks like.</p>
        <StoryBy author={demo.authors.get(s.id)} /><StoryText story={s} />
      </StoryRow> })),
  ];
  const found = filterStories(listed, chosen);
  const link = (change: Partial<Record<keyof typeof chosen, string>>) => { const kept = Object.entries({ ...chosen, sort: sort === "recommended" ? "" : sort, ...change }).filter(([, value]) => value); return `/stories${kept.length ? `?${new URLSearchParams(kept)}` : ""}`; };
  const active = [q && { name: `“${q}”`, href: link({ q: "" }) }, field && { name: fieldLabels[field], href: link({ field: "" }) }, kind && { name: kinds[kind], href: link({ kind: "" }) }, from && { name: origins[from], href: link({ from: "" }) }].filter((one) => one !== "");
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>);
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
    <FilterForm action="/stories" values={{ q, field, kind, from, sort }} className="offer-search">
      <label className="offer-query"><span className="sr-only">Search</span><Search size={17} aria-hidden="true" /><input name="q" type="search" defaultValue={q} maxLength={80} placeholder="Company, topic or role" /></label>
      <label><span>About</span><select name="kind" defaultValue={kind} data-on={kind ? "" : undefined}><option value="">Everything</option>{options(kinds)}</select></label>
      <label><span>Field</span><select name="field" defaultValue={field} data-on={field ? "" : undefined}><option value="">All fields</option>{options(fieldLabels)}</select></label>
      <label><span>From</span><select name="from" defaultValue={from} data-on={from ? "" : undefined}><option value="">Everyone</option>{options(origins)}</select></label>
      <label><span>Sort by</span><select name="sort" defaultValue={sort}>{options(storySorts)}</select></label>
    </FilterForm>
    {active.length > 0 && <div className="offer-active">
      {active.map((one) => <Link key={one.name} href={one.href} scroll={false} aria-label={`Remove ${one.name}`}>{one.name}<X size={15} aria-hidden="true" /><Pending /></Link>)}
      {active.length > 1 && <Link href={link({ q: "", field: "", kind: "", from: "" })} scroll={false} data-clear="">Clear all<Pending /></Link>}</div>}
    {!found.length && <Note title="No story matches these filters" href="/stories" action="Show all stories" />}
    {found.some((s) => s.origin === "student") && <RefreshOnReturn />}
    {found.length > 0 && <OpenRows><StoryRows>{found.map((s) => s.row)}</StoryRows></OpenRows>}
    {found.some((s) => s.origin !== "demo") && <p className="mt-6 text-sm text-muted-foreground">Each story is one person&apos;s experience, not an employer requirement. Is one yours? Tell us and we take it down.</p>}
  </>;
}
