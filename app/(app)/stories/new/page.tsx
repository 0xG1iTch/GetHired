import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { StoryForm } from "@/components/stories/story-form";
import { listCompanies } from "@/services/companies";
import { cvJobs } from "@/services/cv";
import { identity } from "@/services/identity";
import { careerPaths } from "@/services/paths";
import { getPreferences } from "@/services/preferences";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Tell a story" };

// Owner: Aymane. The one place to tell something about a company: worked there, interviewed, a friend's story or something heard, private or shared (UX-25, UX-65).
// `next=profile` is the first visit: asked once after connecting accounts, and skipping is as easy as answering (PROD-01).
// `company` comes from a company page. `cv` is a job of their CV, read from the student's own row, never from the address.
export default async function NewStoryPage({ searchParams }: { searchParams: Promise<{ company?: string; cv?: string; next?: string }> }) {
  const [viewer, { company: id, cv, next }] = await Promise.all([requireViewer(), searchParams]);
  const [companies, connections, choice, profile] = await Promise.all([listCompanies(viewer), identity.listConnections(viewer), getPreferences(viewer), myPublicProfile(viewer)]);
  const company = companies.find((c) => c.id === id), job = cv ? (await cvJobs(viewer, companies))[Number(cv)] : undefined;
  return (
    <>
      <BackLink href="/stories" label="Student stories" />
      <PageHeader title="Tell a story">{job ? "Your CV gave us the facts. Add how you got in, what they asked and what you learned." : "Keep it for your next interview, or share it with other students. You choose at the end."}</PageHeader>
      {next === "profile" && <Button asChild variant="outline" size="lg" className="mb-8 h-11 px-5"><Link href="/settings/projects">Not yet, skip this</Link></Button>}
      <StoryForm key={cv ?? id} toProfile={next === "profile"} hasProfile={profile.isOpen} draftKey={`story-new-${job ? `cv${cv}` : company?.id ?? "any"}-${viewer.userId}`} login={connections.find((c) => c.provider === "42" && c.status === "connected")?.login ?? null}
        start={{ companies, given: job ? { company: job.company, what: "work", role: job.role, text: job.text, year: job.year } : company && { company: company.name },
          field: job?.field ?? careerPaths.find((p) => p.id === choice.pathId)?.field ?? null, engagement: job ? job.engagement : "internship", thisYear: new Date().getFullYear() }} />
    </>
  );
}
