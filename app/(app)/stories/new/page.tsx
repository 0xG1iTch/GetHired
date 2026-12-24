import type { Metadata } from "next";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { StoryForm } from "@/components/stories/story-form";
import { listCompanies } from "@/services/companies";
import { identity } from "@/services/identity";
import { careerPaths } from "@/services/paths";
import { getPreferences } from "@/services/preferences";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Share a story" };

// Owner: Aymane. Y4. One page: where, what happened, public or anonymous.
export default async function NewStoryPage() {
  const viewer = await requireViewer();
  const [companies, connections, choice] = await Promise.all([listCompanies(viewer), identity.listConnections(viewer), getPreferences(viewer)]);
  return (
    <>
      <BackLink href="/stories" label="Student stories" />
      <PageHeader title="Share a story">Tell the next student what you wish you had known.</PageHeader>
      <StoryForm draftKey={`story-new-${viewer.userId}`} login={connections.find((c) => c.provider === "42" && c.status === "connected")?.login ?? null}
        start={{ companies, field: careerPaths.find((p) => p.id === choice.pathId)?.field ?? null, engagement: choice.preferences.engagement, thisYear: new Date().getFullYear() }} />
    </>
  );
}
