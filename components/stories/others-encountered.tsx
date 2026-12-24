import Link from "next/link";
import type { Author } from "@/services/stories";
import type { ToldStory } from "@/services/community";
import type { PublicStory } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { Note } from "@/components/shell/note";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { formStoriesAt } from "@/lib/survey";
import { FormStoryCard } from "./form-story";
import { ReportableStory } from "./reportable-story";
import { StoryBy } from "./story-by";
import { StoryText } from "./story-text";

/** Approved stories, the same on the role page and the company page. `stories` is null when they can't be loaded. The count is in People1337. */
export function OthersEncountered({ companyId, stories, authors, isFictional }: { companyId: string; stories: (PublicStory & Partial<Pick<ToldStory, "toldBy">>)[] | null; authors?: Map<string, Author> | null; isFictional: boolean }) {
  const told = isFictional ? [] : formStoriesAt(companyId);
  return (
    <section id="stories" className="scroll-mt-5 rounded-lg border p-5">
      <h2 className="text-2xl font-semibold">Others encountered</h2>
      <p className="mt-1 text-muted-foreground">What students met here, in interviews or at work.</p>
      {!stories ? <Note title="The stories didn't load">Reload the page to try again. The rest of this page is up to date.</Note>
        : !stories.length && !told.length && <Note title="Student stories will appear here">
            A story appears after its author sends it and a reviewer approves it. This says nothing about the company.</Note>}
      {stories && stories.length > 0 && <RefreshOnReturn />}
      {stories?.map((s) => (
        <article id={`story-${s.id}`} key={s.id} className="mt-4 scroll-mt-5 border-t pt-3">
          <StoryBy toldBy={s.toldBy} author={authors?.get(s.id)} />
          <p className="text-sm text-muted-foreground">
            {isFictional ? "Fictional example" : "Community report"} · {fieldLabels[s.field]} · {s.engagement} · {s.year} · {s.kind} · revision {s.revision}
          </p>
          <ReportableStory id={s.id}>
            <StoryText story={s} />
            <p className="mt-2 text-sm">{s.toldBy && s.toldBy !== "me" ? "Second-hand: the author didn't live it. A reviewer read the text but can't confirm it." : "One person's experience, checked before publishing."} It is not an employer requirement.</p>
          </ReportableStory>
        </article>
      ))}
      {told.map((s) => <article key={s.id} className="mt-4 border-t pt-4"><FormStoryCard story={s} /></article>)}
      {told.length > 0 && <p className="mt-4 text-sm">One person&apos;s experience each, from our student form. It is not an employer requirement, and it is not in the count of 1337 students. <Link href="/stories#form" className="text-primary underline">About the form</Link></p>}
    </section>
  );
}
