import type { Metadata } from "next";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { StoryForm } from "@/components/stories/story-form";
import { listCompanies } from "@/services/companies";
import { cvJobs } from "@/services/cv";
import { identity } from "@/services/identity";
import { careerPaths } from "@/services/paths";
import { myNote } from "@/services/notes";
import { getPreferences } from "@/services/preferences";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Share a story" };

// Owner: Aymane. Y4. One page: who it is about, where, what happened, with a name or anonymous.
// `company` comes from a company page. `note` also brings the text of the private note, and `cv` a job of their CV, read from the student's own row, never from the address.
export default async function NewStoryPage({ searchParams }: { searchParams: Promise<{ company?: string; note?: string; cv?: string }> }) {
  const [viewer, { company: id, note: withNote, cv }] = await Promise.all([requireViewer(), searchParams]);
  const [companies, connections, choice, profile, note] = await Promise.all([listCompanies(viewer), identity.listConnections(viewer), getPreferences(viewer), myPublicProfile(viewer), id && withNote ? myNote(viewer, id) : null]);
  const company = companies.find((c) => c.id === id), job = cv ? (await cvJobs(viewer, companies))[Number(cv)] : undefined;
  return (
    <>
      <BackLink href="/stories" label="Student stories" />
      <PageHeader title="Share a story">{job ? "Your CV gives the facts. Add how you got in, what they asked and what you learned." : "Yours, a friend's, or something you heard."} Your own is also your answer when an interviewer asks about it.</PageHeader>
      <StoryForm key={cv ?? id} hasProfile={profile.isOpen} draftKey={`story-new-${job ? `cv${cv}` : company?.id ?? "any"}-${viewer.userId}`} login={connections.find((c) => c.provider === "42" && c.status === "connected")?.login ?? null}
        start={{ companies, given: job ? { company: job.company, toldBy: "me", text: job.text, year: job.year, applied: false } : company && { company: company.name, toldBy: note?.toldBy, text: note?.body, year: note?.year && note.year >= 2018 ? note.year : null, applied: note?.kind ? note.kind === "They only applied" : null }, field: job?.field ?? careerPaths.find((p) => p.id === choice.pathId)?.field ?? null, engagement: job ? job.engagement : note?.kind === "Job" || note?.kind === "Freelance work" ? "job" : note?.kind === "Internship" ? "internship" : choice.preferences.engagement, thisYear: new Date().getFullYear() }} />
    </>
  );
}
