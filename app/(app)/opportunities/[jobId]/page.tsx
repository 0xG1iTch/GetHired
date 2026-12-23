import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { matching } from "@/services/matching";
import { evidence } from "@/services/evidence";
import { community } from "@/services/community";
import { sourcePolicies } from "@/services/jobs";
import { requireViewer } from "../../viewer";
export default async function RolePage({ params, searchParams }: { params: Promise<{ jobId: string }>; searchParams: Promise<{ back?: string }> }) {
  const viewer = await requireViewer(); const { jobId } = await params;
  const back = (await searchParams).back;
  const backHref = back?.startsWith("/opportunities?") && !back.includes("\\") ? back : "/opportunities";
  let match;
  try { match = await matching.explainMatch(viewer, jobId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const [rows, policies, stories] = await Promise.all([evidence.listEvidence(viewer), sourcePolicies(viewer),
    match.job.isFictional ? community.getExperiences(viewer, match.job.companyId, match.job.field) : Promise.resolve([])]);
  const source = policies.find(p => p.id === match.job.sourceId);
  return <>
    <Link href={backHref} className="text-primary underline">Back to shortlist</Link>
    <PageContext selected={{ kind: "job", id: jobId }} visibleJobIds={[]} />
    <PageHeader title={match.job.title}>{match.job.isFictional ? "Fictional demo listing · " : ""}Fit {match.fit.toFixed(1)} / 100. This is not a hiring probability.</PageHeader>
    <div className="grid gap-6">
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">Employer asks</h2>
        <p className="mt-3">Required skills: {match.job.requiredSkills.join(", ") || "Not specified"}</p>
        <p>Tasks: {match.job.tasks.join(", ") || "Not specified"}</p>
        {match.job.educationText && <p className="mt-3">Needs confirmation: {match.job.educationText}</p>}
        <p className="mt-3 text-sm text-muted-foreground">Source: {source?.attribution ?? match.job.sourceId}. Last checked {match.job.lastCheckedAt.slice(0, 10)}.</p>
        <a href={match.job.applyUrl} rel="noreferrer" target="_blank" className="mt-3 inline-block text-primary underline">{match.job.isFictional ? "View fictional source" : "View listing and apply on employer site"}</a>
      </section>
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">You can show</h2>
        {!match.met.length && <p className="mt-3">No confirmed matching skills yet.</p>}
        <ul className="mt-3 grid gap-3">{match.met.map(item => <li key={item.skill}><strong>{item.skill}</strong><ul>{rows.filter(r => item.evidenceIds.includes(r.id) && r.status === "confirmed").map(r => <li key={r.id}>{r.claim} <span className="text-sm text-muted-foreground">— {r.sourceRef}</span></li>)}</ul></li>)}</ul>
        <p className="mt-3">Gaps: {match.missing.join(", ") || "No listed required skills missing"}</p>
        <Link href="/profile" className="mt-3 inline-block text-primary underline">Review your evidence</Link>
      </section>
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">Others encountered</h2>
        {!stories.length && <p className="mt-3">Limited shared history</p>}
        {stories.map(s => <article id={`story-${s.id}`} key={s.id} className="mt-4 border-t pt-3"><p className="text-sm text-muted-foreground">Fictional community example · {s.year} · {s.kind} · revision {s.revision}</p><p>{s.themes.join(", ")}</p><p>{s.advice}</p><p className="text-sm">Source: approved demo story {s.id}. Individual experience is not an employer requirement.</p></article>)}
      </section>
    </div>
  </>;
}
