import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { fieldLabels, outcomeLabels } from "@/lib/experience";
import { listMyExperiences } from "@/services/experiences";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My experiences" };

// Owner: Aymane. Y2. The consent switch comes with Y3, stories with Y4.
export default async function ExperiencesPage() {
  const experiences = await listMyExperiences(await requireViewer());
  return (
    <>
      <PageHeader title="My experiences">Your interviews, internships and jobs. Only you can see this page.</PageHeader>
      <Button asChild size="lg" className="mb-8 h-11 px-5"><Link href="/experiences/new">Add an experience</Link></Button>
      {!experiences.length && <p className="rounded-lg border p-6">Nothing saved yet. Adding one is optional.</p>}
      <ul className="divide-y border-y empty:hidden">
        {experiences.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 py-5">
            {e.companyFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo company</p>}
            <h2 className="text-xl font-semibold break-words">{e.roleTitle}, {e.companyName}</h2>
            <p>{e.engagement === "job" ? "Job" : "Internship"}, {fieldLabels[e.field]}, {e.year}</p>
            <p className="text-muted-foreground">
              {e.kind === "work"
                ? e.currentlyWorking ? "Working there now" : "Worked there"
                : `Application. Reached: ${e.stageReached}. ${outcomeLabels[e.outcome]}.`}
            </p>
            {!e.companyReviewed && <p className="text-sm text-muted-foreground">New company, not reviewed yet. Only you see it.</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
