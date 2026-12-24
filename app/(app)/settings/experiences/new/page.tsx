import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceForm } from "@/components/experiences/experience-form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { listCompanies } from "@/services/companies";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Add an experience" };

// Owner: Aymane. Y2, asked once after connecting accounts and open later from "My experiences".
export default async function NewExperiencePage() {
  const viewer = await requireViewer();
  const companies = await listCompanies(viewer);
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
      <ExperienceForm draftKey={`experience-${viewer.userId}`} companies={companies} thisYear={new Date().getFullYear()} />
    </>
  );
}
