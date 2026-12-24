import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { StoryForm } from "@/components/stories/story-form";
import { fieldLabels } from "@/lib/experience";
import { StoryInput, toldText } from "@/lib/story";
import { listMyExperiences } from "@/services/experiences";
import { identity } from "@/services/identity";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Your story" };

// Owner: Aymane. Y4. Someone else's record is "not found", never "forbidden" (ARCH-E19).
export default async function StoryPage({ params }: PageProps<"/stories/[id]">) {
  const [{ id }, viewer] = await Promise.all([params, requireViewer()]);
  const [mine, connections, profile] = await Promise.all([listMyExperiences(viewer), identity.listConnections(viewer), myPublicProfile(viewer)]);
  const experience = mine.find((e) => e.id === id);
  if (!experience) notFound();
  const { story, toldBy, companyName, companyFictional, engagement, field, year, kind } = experience;
  return (
    <>
      <BackLink href="/stories" label="Student stories" />
      <PageHeader title={`Your story about ${companyName}`}>{story.label ?? "What happened, what they asked, what you would do differently. Reread it before your next interview."}</PageHeader>
      {story.published && <p className="mb-4">The published text stays visible until a reviewer approves the new one.</p>}
      <StoryForm hasProfile={profile.isOpen} draftKey={`story-${id}`} login={connections.find((c) => c.provider === "42" && c.status === "connected")?.login ?? null}
        sent={{ experienceId: id, own: toldBy === "me", text: StoryInput.safeParse(story.draft).data?.advice ?? "",
          about: `${companyName}${companyFictional ? " (fictional demo company)" : ""}, ${fieldLabels[field]}, ${engagement}, ${year}, ${kind === "work" ? "worked there" : "applied"}. ${toldText[toldBy]}.` }} />
    </>
  );
}
