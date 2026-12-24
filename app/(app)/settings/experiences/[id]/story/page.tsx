import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { StoryForm } from "@/components/stories/story-form";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { StoryInput } from "@/lib/story";
import { listMyExperiences } from "@/services/experiences";
import { requireViewer } from "@/app/(app)/viewer";
import { withdrawStoryAction } from "@/app/(app)/experiences/story-actions";

export const metadata: Metadata = { title: "Your story" };

// Owner: Aymane. Y4. Someone else's record is "not found", never "forbidden" (ARCH-E19).
export default async function StoryPage({ params }: PageProps<"/settings/experiences/[id]/story">) {
  const { id } = await params;
  const experience = (await listMyExperiences(await requireViewer())).find((e) => e.id === id);
  if (!experience) notFound();
  const { story, companyName, companyFictional, engagement, field, year, kind } = experience;
  return (
    <>
      <BackLink href="/settings/experiences" label="My experiences" />
      <PageHeader title={`Your story about ${companyName}`}>
        A short, honest story can save the next student weeks. Your name is never shown.
      </PageHeader>
      {story.label && <p className="mb-4">{story.label}</p>}
      {story.canWithdraw && (
        <form action={withdrawStoryAction} className="mb-8 flex flex-col items-start gap-2 rounded-lg border p-5">
          <input type="hidden" name="experienceId" value={id} />
          <Button type="submit" variant="outline" className="h-11 px-4">Withdraw the story</Button>
          <p className="text-sm text-muted-foreground">
            It disappears for every reader at once, with any practice tip that used it. Being counted is a separate choice and doesn&apos;t change.
          </p>
        </form>
      )}
      {story.published && <p className="mb-4">You can edit it below. The published version stays visible until a reviewer approves the new one.</p>}
      <StoryForm experienceId={id} draft={StoryInput.safeParse(story.draft).data ?? null}
        about={`${companyName}${companyFictional ? " (fictional demo company)" : ""}, ${fieldLabels[field]}, ${engagement}, ${year}, ${kind === "work" ? "worked there" : "applied"}`} />
    </>
  );
}
