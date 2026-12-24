import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "@/components/stories/reportable-story";
import { FormStoryCard } from "@/components/stories/form-story";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { findings, formStories, surveyDay, surveyPeople } from "@/lib/survey";
import { publishedStories } from "@/services/community";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Student stories" };

// Approved versions only, never the author (ARCH-57). Reading and writing start from the same page.
export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ field?: string; kind?: string }> }) {
  const viewer = await requireViewer();
  const [all, { field, kind }] = await Promise.all([publishedStories(viewer), searchParams]);
  const wanted = (s: { field: string | null; kind: string }) => (!field || s.field === field) && (!kind || s.kind === kind);
  const stories = all.filter(wanted), told = formStories.filter(wanted);
  const select = "ml-2 rounded border bg-background p-2";
  return <>
    <PageHeader title="Student stories" action={<Button asChild className="h-11 px-5"><Link href="/settings/experiences/new?for=story">Share my story</Link></Button>}>
      How other students got in, what interviews asked, and what they would do differently. No story shows a name. A reviewer reads yours first, and you can withdraw it any time.
    </PageHeader>
    <section aria-labelledby="findings">
      <h2 id="findings" className="text-xl font-semibold">What {surveyPeople} students from 1337 told us</h2>
      <ul className="findings">{findings.map(({ said: [some, of], text }) => <li key={text}><strong>{some} of {of}</strong><span>{text}</span></li>)}</ul>
      <p className="mt-3 text-sm text-muted-foreground">From our student form, {day(surveyDay)}.</p>
    </section>
    <h2 className="mt-12 text-2xl font-semibold">Their stories</h2>
    <form className="sorting">
      <label>Field<select key={field} name="field" defaultValue={field ?? ""} className={select}><option value="">All fields</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>About<select key={kind} name="kind" defaultValue={kind ?? ""} className={select}><option value="">Everything</option><option value="application">Applying and interviews</option><option value="work">Working there</option></select></label>
      <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Show</button>
    </form>
    {!stories.length && !told.length && <Note title="No story matches these filters" href="/stories" action="Show all stories" />}
    {stories.length > 0 && <RefreshOnReturn />}
    <ul className="mt-6 grid gap-5 empty:hidden">{stories.map((s) => <li key={s.id} id={`story-${s.id}`} className="scroll-mt-5 rounded-lg border p-5">
      <h3 className="text-xl font-semibold"><Link href={`/companies/${encodeURIComponent(s.companyId)}`} className="underline underline-offset-4">{s.companyName}</Link></h3>
      <p className="text-sm text-muted-foreground">{s.isFictional && "Fictional example · "}{s.kind === "work" ? "Worked there" : "Applied"} · {fieldLabels[s.field]} · {s.engagement} · {s.year}</p>
      <ReportableStory id={s.id}><StoryText story={s} /></ReportableStory>
    </li>)}</ul>
    {told.length > 0 && <section aria-labelledby="form" className="mt-8">
      <h3 id="form" className="text-lg font-semibold">{told.length} from our student form</h3>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">Only from students who let us quote them without their name. We leave out the year, the city and the campus. If one is yours and you changed your mind, write to us where you got the form and we remove it.</p>
      <ul className="mt-4 grid gap-4">{told.map((s) => <li key={s.id} id={s.id} className="scroll-mt-5 rounded-lg border p-5"><FormStoryCard story={s} linked /></li>)}</ul>
    </section>}
    {(stories.length > 0 || told.length > 0) && <p className="mt-6 text-sm text-muted-foreground">Each story is one person&apos;s experience. It is not an employer requirement.</p>}
  </>;
}
