import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { matching } from "@/services/matching";
import { evidence } from "@/services/evidence";
import { prepareRole } from "@/services/preparation";
import { sourcePolicies } from "@/services/jobs";
import { ReportableStory } from "@/components/stories/reportable-story";
import { StoryText } from "@/components/stories/story-text";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { requireViewer } from "../../viewer";
export default async function RolePage({ params, searchParams }: { params: Promise<{ jobId: string }>; searchParams: Promise<{ back?: string }> }) {
  const viewer = await requireViewer(); const { jobId } = await params;
  const back = (await searchParams).back;
  const backHref = back?.startsWith("/opportunities?") && !back.includes("\\") ? back : "/opportunities";
  let match;
  try { match = await matching.explainMatch(viewer, jobId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const [rows, policies, { stories, practice, unavailable }] = await Promise.all([evidence.listEvidence(viewer), sourcePolicies(viewer),
    prepareRole(viewer, match)]);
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
        {match.job.isFictional ? <p className="mt-3">This is a demo listing, so there is nothing to apply to.</p>
          : <a href={match.job.applyUrl} rel="noreferrer" target="_blank" className="mt-3 inline-block text-primary underline">View listing and apply on employer site</a>}
      </section>
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">You can show</h2>
        {!match.met.length && <p className="mt-3">No confirmed matching skills yet.</p>}
        <ul className="mt-3 grid gap-3">{match.met.map(item => <li key={item.skill}><strong>{item.skill}</strong><ul>{rows.filter(r => item.evidenceIds.includes(r.id) && r.status === "confirmed").map(r => <li key={r.id}>{r.claim} <span className="text-sm text-muted-foreground">— {r.sourceRef}</span></li>)}</ul></li>)}</ul>
        <p className="mt-3">Gaps: {match.missing.join(", ") || "No listed required skills missing"}</p>
        <Link href="/profile" className="mt-3 inline-block text-primary underline">Review your evidence</Link>
      </section>
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">Others encountered</h2>
        <div className="mt-3"><PlacementLine match={match} /></div>
        {!stories.length && (unavailable || match.placement.visible) && <p>{unavailable ? "Community stories are temporarily unavailable." : "Stories: limited shared history"}</p>}
        {stories.length > 0 && <RefreshOnReturn />}
        {stories.map(s => <article id={`story-${s.id}`} key={s.id} className="mt-4 border-t pt-3"><p className="text-sm text-muted-foreground">{match.job.isFictional ? "Fictional example" : "Community report"} · {s.year} · {s.kind} · revision {s.revision}</p><ReportableStory id={s.id}><StoryText story={s} /><p className="mt-2 text-sm">Source: approved story {s.id}. Individual experience is not an employer requirement.</p></ReportableStory></article>)}
      </section>
      <section className="rounded-lg border p-5">
        <h2 className="text-2xl font-semibold">Practise for this role</h2>
        <p className="mt-3">{practice.action}</p><p>{practice.why}</p>
        {practice.communityTip && <p>Others encountered “{practice.communityTip.theme}”. Treat this as an example, not a requirement.</p>}
        <p>Source: {source?.attribution ?? match.job.sourceId}</p>
        {practice.sources.filter(s => s.kind === "story").map(s => <a key={s.id} className="underline" href={s.href}>Read the approved story</a>)}
      </section>
    </div>
  </>;
}
