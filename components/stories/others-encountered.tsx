import type { PlacementSummary, PublicStory } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { ReportableStory } from "./reportable-story";
import { StoryText } from "./story-text";

/** Counts and approved stories, the same on the role page and the company page. `stories` is null when they can't be loaded. */
export function OthersEncountered({ stories, placements, isFictional }: { stories: PublicStory[] | null; placements: PlacementSummary[]; isFictional: boolean }) {
  const counted = placements.filter((p) => p.visible);
  return (
    <section className="rounded-lg border p-5">
      <h2 className="text-2xl font-semibold">Others encountered</h2>
      <div className="mt-3">
        {counted.map((p) => <PlacementLine key={p.field} match={{ job: { field: p.field, isFictional }, placement: p }} />)}
        {!counted.length && <p className="text-muted-foreground">Limited shared history</p>}
      </div>
      {!stories && <p>Community stories are temporarily unavailable.</p>}
      {stories?.length === 0 && counted.length > 0 && <p>Stories: limited shared history</p>}
      {stories && stories.length > 0 && <RefreshOnReturn />}
      {stories?.map((s) => (
        <article id={`story-${s.id}`} key={s.id} className="mt-4 scroll-mt-5 border-t pt-3">
          <p className="text-sm text-muted-foreground">
            {isFictional ? "Fictional example" : "Community report"} · {fieldLabels[s.field]} · {s.engagement} · {s.year} · {s.kind} · revision {s.revision}
          </p>
          <ReportableStory id={s.id}>
            <StoryText story={s} />
            <p className="mt-2 text-sm">One person&apos;s experience, checked before publishing. It is not an employer requirement.</p>
          </ReportableStory>
        </article>
      ))}
    </section>
  );
}
