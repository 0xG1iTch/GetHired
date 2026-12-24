import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceForm } from "@/components/experiences/experience-form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { listCompanies } from "@/services/companies";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Add an experience" };

// Owner: Aymane. Y2, asked once after connecting accounts and open later from "My experiences".
// With ?for=story it is step 1 of sharing a story, so it leads to the story instead of the profile.
export default async function NewExperiencePage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const viewer = await requireViewer();
  const [companies, { for: goal }] = await Promise.all([listCompanies(viewer), searchParams]);
  const form = { draftKey: `experience-${viewer.userId}`, companies, thisYear: new Date().getFullYear() };
  if (goal === "story") return (
    <>
      <PageHeader title="Share your story">
        Step 1 of 2: say where it happened. Step 2: write what the next student should know. Readers see the company, field and year, never your name.
      </PageHeader>
      <p className="mb-8">Already added this place? <Link href="/settings/experiences" className="text-primary underline">Pick it in My experiences</Link></p>
      <ExperienceForm {...form} forStory />
    </>
  );
  return (
    <>
      <PageHeader title="Your experience so far">
        One short question, and you can skip it. Skipping changes nothing in what GetHired shows you.
      </PageHeader>
      {/* Above the form: skipping is as easy to find as answering (PROD-01). */}
      <div className="mb-8 flex flex-wrap gap-3">
        <Button asChild variant="outline" size="lg" className="h-11 px-5"><Link href="/settings/projects">I have no experience yet</Link></Button>
        <Button asChild variant="outline" size="lg" className="h-11 px-5"><Link href="/settings/projects">Skip for now</Link></Button>
      </div>
      <ExperienceForm {...form} />
    </>
  );
}
