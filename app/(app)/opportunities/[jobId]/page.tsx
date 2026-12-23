import { education } from "@/lib/education";
import { getPreferences } from "@/services/preferences";
import {Tracker} from "@/components/profile/tracker";
import {readCareer} from "@/services/career";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { matching } from "@/services/matching";
import { evidence } from "@/services/evidence";
import { prepareRole } from "@/services/preparation";
import { companyCards } from "@/services/companies";
import { sourcePolicies } from "@/services/jobs";
import { CompanyLogo } from "@/components/companies/logo";
import { day } from "@/lib/day";
import { skillLabel } from "@/lib/skills";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { PracticeCard } from "@/components/opportunities/practice-card";
import { requireViewer } from "../../viewer";
export default async function RolePage({ params, searchParams }: { params: Promise<{ jobId: string }>; searchParams: Promise<{ back?: string }> }) {
  const viewer = await requireViewer(); const { jobId } = await params;
  const back = (await searchParams).back;
  const backHref = back === "/agent" ? back : back?.startsWith("/opportunities?") && !back.includes("\\") ? back : "/opportunities";
  let match;
  try { match = await matching.explainMatch(viewer, jobId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const [rows, policies, [company], { stories, practice, unavailable }] = await Promise.all([evidence.listEvidence(viewer), sourcePolicies(viewer),
    companyCards(viewer, [match.job.companyId]), prepareRole(viewer, match)]);
  const entry = (await readCareer(viewer)).applications.find(a=>a.jobId===jobId);
  const rule = education(match.job.educationText,(await getPreferences(viewer)).qualification);
  const source = policies.find(p => p.id === match.job.sourceId);
  return <>
    <Link href={backHref} className="text-primary underline">{backHref === "/agent" ? "Back to career agent" : "Back to shortlist"}</Link>
    <PageContext selected={{ kind: "job", id: jobId }} visibleJobIds={[]} />
    {company && <p className="mt-4 flex items-center gap-3"><CompanyLogo name={company.name} logo={company.logo} /><Link href={`/companies/${encodeURIComponent(company.id)}`} className="text-primary underline">{company.name}</Link></p>}
    <PageHeader title={match.job.title}>{match.job.isFictional ? "Fictional demo listing · " : `${match.job.city ?? "Morocco, city not given"} · posted ${day(match.job.postedOn)} · `}Fit {match.fit.toFixed(1)} / 100. This is not a hiring probability.</PageHeader>
    <Tracker key={jobId} jobId={jobId} entry={entry}/>
    <div className="grid gap-6">
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">Employer asks</h2>
        <p className="mt-3">Required skills: {match.job.requiredSkills.map(skillLabel).join(", ") || "Not specified"}</p>
        <p>Tasks: {match.job.tasks.map(skillLabel).join(", ") || "Not specified"}</p>
        <p className="mt-3">{rule.reason}{match.job.educationText && `: ${match.job.educationText}`}</p>
        <p className="mt-3 text-sm text-muted-foreground">Source: {source?.attribution ?? match.job.sourceId}. Last checked {day(match.job.lastCheckedAt)}.</p>
        {match.job.isFictional ? <p className="mt-3">This is a demo listing, so there is nothing to apply to.</p>
          : <a href={match.job.applyUrl} rel="noreferrer" target="_blank" className="mt-3 inline-block text-primary underline">Open original offer</a>}
      </section>
      <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">You can show</h2>
        {!match.met.length && <p className="mt-3">No confirmed matching skills yet.</p>}
        <ul className="mt-3 grid gap-3">{match.met.map(item => <li key={item.skill}><strong>{skillLabel(item.skill)}</strong><ul>{rows.filter(r => item.evidenceIds.includes(r.id) && r.status === "confirmed").map(r => <li key={r.id}>{r.claim} <span className="text-sm text-muted-foreground">— {r.sourceRef}</span></li>)}</ul></li>)}</ul>
        <p className="mt-3">Gaps: {match.missing.map(skillLabel).join(", ") || "No listed required skills missing"}</p>
        <Link href="/profile" className="mt-3 inline-block text-primary underline">Review your evidence</Link>
      </section>
      <div>
        <OthersEncountered stories={unavailable ? null : stories} placements={[match.placement]} isFictional={match.job.isFictional} />
        <Link href={`/companies/${encodeURIComponent(match.job.companyId)}`} className="mt-3 inline-block text-primary underline">Everything students shared about this company</Link>
      </div>
      <section id="practice" className="rounded-lg border p-5">
        <h2 className="text-2xl font-semibold">Practise for this role</h2>
        <PracticeCard jobId={jobId} approvedIds={stories.map(s => s.id)}>
          <p>{practice.action}</p><p>{practice.why}</p>
          {practice.communityTip && <p>Others encountered “{practice.communityTip.theme}”. Treat this as an example, not a requirement.</p>}
          <p className="text-sm text-muted-foreground">Source: {source?.attribution ?? match.job.sourceId}</p>
          {practice.sources.filter(s => s.kind === "story").map(s => <a key={s.id} className="w-fit text-primary underline" href={`#story-${encodeURIComponent(s.id)}`}>Read the approved story</a>)}
        </PracticeCard>
      </section>
    </div>
  </>;
}
