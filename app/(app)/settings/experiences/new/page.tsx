import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceForm } from "@/components/experiences/experience-form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { listCompanies } from "@/services/companies";
import { cvJobs } from "@/services/cv";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Add an experience" };

// Owner: Aymane. Y2, asked once after connecting accounts and open later from "My experiences".
// `cv` is the place of a job in the student's own CV. Its text is read from their row, never from the address.
export default async function NewExperiencePage({ searchParams }: { searchParams: Promise<{ cv?: string }> }) {
  const [viewer, { cv }] = await Promise.all([requireViewer(), searchParams]);
  const companies = await listCompanies(viewer), given = cv ? (await cvJobs(viewer, companies))[Number(cv)] : undefined;
  return (
    <>
      <PageHeader title={given ? "Check this job from your CV" : "Did you work somewhere?"}>
        {given ? "We filled what your CV says. Correct what is wrong, then confirm it. Only you see it." : <>An internship, a job or freelance work. <Link href="/cv" className="text-primary underline underline-offset-4">Add your CV</Link> and we fill this for you. Only you see it, and you can skip it.</>}
      </PageHeader>
      {/* Above the form: skipping is as easy to find as answering (PROD-01). */}
      <div className="mb-8 flex flex-wrap gap-3">
        <Button asChild variant="outline" size="lg" className="h-11 px-5"><Link href={given ? "/cv" : "/settings/projects"}>{given ? "Back to my CV" : "Not yet, skip this"}</Link></Button>
      </div>
      <ExperienceForm given={given} draftKey={`experience-${given ? `cv${cv}-` : ""}${viewer.userId}`} companies={companies} thisYear={new Date().getFullYear()} />
    </>
  );
}
