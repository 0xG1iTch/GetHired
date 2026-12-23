import type { Metadata } from "next";
import Link from "next/link";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "@/components/stories/reportable-story";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { publishedStories } from "@/services/community";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Student stories" };

// Approved versions only, never the author (ARCH-57). Reading and writing start from the same page.
export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ field?: string; kind?: string }> }) {
  const viewer = await requireViewer();
  const [all, { field, kind }] = await Promise.all([publishedStories(viewer), searchParams]);
  const stories = all.filter((s) => (!field || s.field === field) && (!kind || s.kind === kind));
  const select = "ml-2 rounded border bg-background p-2";
  return <>
    <PageHeader title="Student stories">How other students got in, what interviews asked, and what they would do differently. A reviewer reads each story first, and no story shows a name.</PageHeader>
    <section className="briefing">
      <h2 className="text-xl font-semibold">Worked or interviewed somewhere?</h2>
      <p className="mt-1">Add the experience, then share its story. It takes four steps: write, preview, a reviewer reads it, students read it. You can withdraw it any time.</p>
      <Button asChild className="mt-3 h-11 px-5"><Link href="/experiences">Share my story</Link></Button>
    </section>
    {all.length > 0 && <form className="sorting">
      <label>Field<select key={field} name="field" defaultValue={field ?? ""} className={select}><option value="">All fields</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>About<select key={kind} name="kind" defaultValue={kind ?? ""} className={select}><option value="">Everything</option><option value="application">Applying and interviews</option><option value="work">Working there</option></select></label>
      <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Show</button>
    </form>}
    {!all.length && <Note title="No story is published yet" href="/experiences/new" action="Add an experience">The first ones appear here once their authors send them and a reviewer approves them.</Note>}
    {all.length > 0 && !stories.length && <Note title="No story matches these filters" href="/stories" action="Show all stories" />}
    {stories.length > 0 && <RefreshOnReturn />}
    <ul className="mt-6 grid gap-5 empty:hidden">{stories.map((s) => <li key={s.id} id={`story-${s.id}`} className="scroll-mt-5 rounded-lg border p-5">
      <h2 className="text-xl font-semibold"><Link href={`/companies/${encodeURIComponent(s.companyId)}`} className="underline underline-offset-4">{s.companyName}</Link></h2>
      <p className="text-sm text-muted-foreground">{s.isFictional && "Fictional example · "}{s.kind === "work" ? "Worked there" : "Applied"} · {fieldLabels[s.field]} · {s.engagement} · {s.year}</p>
      <ReportableStory id={s.id}><StoryText story={s} /></ReportableStory>
    </li>)}</ul>
    {stories.length > 0 && <p className="mt-6 text-sm text-muted-foreground">Each story is one person&apos;s experience. It is not an employer requirement.</p>}
  </>;
}
