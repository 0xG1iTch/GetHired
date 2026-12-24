"use client";
import { useActionState } from "react";
import Link from "next/link";
import { addCvJobAction, countCvJobsAction } from "@/app/(app)/cv/actions";
import { CompanyLogo } from "@/components/companies/logo";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { logoOf } from "@/lib/logos";

/** `at` is the job's place in the CV. `saved` is its row in My experiences, or null when the student has to confirm it (UX-75). `counted`: "number" is the older yes, without the year and the type. */
export type CvPlace = { at: number; role: string; company: string; companyId: string | null; period: string; field: string | null; ready: boolean; saved: { id: string; counted: "all" | "number" | null; hasStory: boolean } | null };
export function CvPlaces({ jobs, has42 }: { jobs: CvPlace[]; has42: boolean }) {
  const [problem, add, adding] = useActionState(addCvJobAction, null), [failed, count, counting] = useActionState(countCvJobsAction, null);
  if (!jobs.length) return null;
  const saved = jobs.flatMap((job) => job.saved ? [{ ...job.saved, company: job.company }] : []), open = saved.filter((one) => !one.counted), counted = saved.filter((one) => one.counted), older = saved.filter((one) => one.counted === "number");
  const names = (list: typeof saved) => [...new Set(list.map((one) => one.company))].join(", ");
  return <section className="cv-card mt-6" aria-labelledby="cv-places"><h2 id="cv-places">Your jobs</h2>
    <p>{saved.length ? <>Read from your CV and saved in <Link href="/settings/experiences" className="underline underline-offset-4">My experiences</Link>. Only you see them.</> : "Read from your CV. Add them to My experiences, where only you see them."}</p>
    <ul className="cv-places">{jobs.map((job) => <li key={job.at}>
      <CompanyLogo name={job.company || job.role} logo={job.companyId ? logoOf(job.companyId) : undefined} />
      <div><b>{job.role || "Your role"}</b><small>{[job.company || "Company to add", job.field, job.period].filter(Boolean).join(", ")}</small></div>
      {job.saved ? <Link href={job.saved.hasStory ? `/stories/${job.saved.id}` : `/stories/new?cv=${job.at}`} className="cv-place-link">{job.saved.hasStory ? "Open the story" : "Make it a story"}</Link>
        : job.ready ? <form action={add} className="cv-job-add"><input type="hidden" name="at" value={job.at} />{!job.field && <select name="field" required defaultValue="" aria-label={`Field of ${job.role} at ${job.company}`}><option value="" disabled>Which field?</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>}<Button type="submit" variant="outline" className="h-11 px-5" disabled={adding} aria-label={`Add ${job.role} at ${job.company}`}>Add it</Button></form>
        : <Link href={`/stories/new?cv=${job.at}`} className="cv-place-link">Add what is missing</Link>}
    </li>)}</ul>
    {open.length > 0 && (has42 ? <form action={count} className="cv-count">{open.map((one) => <input key={one.id} type="hidden" name="experienceId" value={one.id} />)}
      <Button type="submit" variant="outline" className="h-11 px-5" disabled={counting}>Count me, without my name</Button>
      <p>For {names(open)}. Helps the next students see how many people from 1337 worked there, in which years, as interns or in a job, and which skills they share. Each fact shows only from 3 people, never your name. Stop any time.</p></form>
      : <p><Link href="/settings/connections" className="underline underline-offset-4">Connect your 42 account</Link> if you want to be counted there, without your name.</p>)}
    {has42 && older.length > 0 && <form action={count} className="cv-count">{older.map((one) => <input key={one.id} type="hidden" name="experienceId" value={one.id} />)}
      <Button type="submit" variant="outline" className="h-11 px-5" disabled={counting}>Also share the year, type and skills</Button>
      <p>You are already in the number of {names(older)}. This adds which years, intern or job, and your skills. Each fact shows only from 3 people, never your name.</p></form>}
    {counted.length > 0 && <form action={count} className="cv-count">{counted.map((one) => <input key={one.id} type="hidden" name="experienceId" value={one.id} />)}<input type="hidden" name="enabled" value="false" />
      <Button type="submit" variant="outline" className="h-11 px-5" disabled={counting}>Stop counting me</Button><p>You are in the totals of {names(counted)}, without your name. Choose one by one in <Link href="/settings/experiences" className="underline underline-offset-4">My experiences</Link>.</p></form>}
    {(problem ?? failed) && <p role="alert" className="text-destructive">{problem ?? failed}</p>}
  </section>;
}
