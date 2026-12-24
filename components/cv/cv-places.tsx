import Link from "next/link";
import { CompanyLogo } from "@/components/companies/logo";
import { Button } from "@/components/ui/button";
import type { CvJob } from "@/lib/cv-jobs";
import { logoOf } from "@/lib/logos";

/** Jobs found in the CV that are not in My experiences yet. `at` is the job's place in the CV (UX-75). Nothing is saved from here. */
export function CvPlaces({ jobs }: { jobs: (CvJob & { at: number })[] }) {
  if (!jobs.length) return null;
  return <section className="cv-card mt-6" aria-labelledby="cv-places"><h2 id="cv-places">Get more from the jobs in your CV</h2>
    <p>We fill the forms from your CV. You check them, and nothing is saved before that.</p>
    <ul className="cv-places">{jobs.map((job) => <li key={job.at}>
      <CompanyLogo name={job.company || job.role} logo={job.companyId ? logoOf(job.companyId) : undefined} />
      <div><b>{job.role || "Your role"}</b><small>{[job.company || "Company to add", job.year].filter(Boolean).join(", ")}</small></div>
      <div className="flex flex-wrap gap-3"><Button asChild className="h-11 px-5"><Link href={`/stories/new?cv=${job.at}`}>Prepare my interview answer</Link></Button>
        <Button asChild variant="outline" className="h-11 px-5"><Link href={`/settings/experiences/new?cv=${job.at}`}>Save it as experience</Link></Button></div>
    </li>)}</ul>
    <p className="text-sm text-muted-foreground">An answer can stay anonymous when you share it. Company pages only use the last 3 years, because tools change fast.</p>
  </section>;
}
