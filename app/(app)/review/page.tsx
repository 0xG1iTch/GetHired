import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { listStoriesToReview } from "@/services/stories";
import { reviewStoryAction } from "../experiences/story-actions";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Review stories" };

const results: Record<string, string> = {
  approved: "Published. Every signed-in student can read this version.",
  refused: "Not published. The author can edit it and send it again.",
  gone: "That story changed or was withdrawn in the meantime. Nothing was published.",
};

// Owner: Aymane. Y4. Reviewers never see who wrote a story or who reported it.
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.isReviewer) notFound();
  const [stories, { result }] = await Promise.all([listStoriesToReview(viewer), searchParams]);
  return (
    <>
      <PageHeader title="Review stories">
        Publish only text that names nobody and has no link, confidential question or solution.
      </PageHeader>
      {result && results[result] && <p role="status" className="mb-4">{results[result]}</p>}
      {!stories.length && <p className="rounded-lg border p-6">Nothing to review.</p>}
      <ul className="divide-y border-y empty:hidden">
        {stories.map((s) => (
          <li key={s.id} className="py-5">
            <h2 className="text-xl font-semibold">{s.companyName ?? "Company not reviewed yet"}</h2>
            <p className="text-sm text-muted-foreground">
              {fieldLabels[s.field]}, {s.engagement}, {s.year}, {s.kind === "work" ? "worked there" : "applied"}, version {s.revision}
            </p>
            {s.reported && <p className="mt-2 font-semibold">Reported and hidden: {s.reasons.join(", ")}</p>}
            <StoryText story={s} />
            {s.isMine ? <p className="mt-4">This is your own story, so another reviewer must check it.</p> : (
              <form action={reviewStoryAction} className="mt-4 flex flex-wrap items-center gap-3">
                <input type="hidden" name="versionId" value={s.id} />
                {s.companyName
                  ? <Button type="submit" name="decision" value="approve" className="h-11 px-4">Publish</Button>
                  : <p>It can&apos;t be published before the company is reviewed.</p>}
                <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
