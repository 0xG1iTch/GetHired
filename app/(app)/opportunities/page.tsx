import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { MatchReasons } from "@/components/opportunities/match-reasons";
import { matching } from "@/services/matching";
import { companiesForViewer, suggestNextSkills } from "@/services/recommendations";
import { sourcePolicies } from "@/services/jobs";
import { requireViewer } from "../viewer";
export const metadata: Metadata = { title: "Job matches" };
export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ sort?: string; scope?: string }> }) {
  const viewer = await requireViewer(); const params = await searchParams;
  const scope = params.scope === "42" ? "42" : "morocco";
  const [matches, sources] = await Promise.all([matching.findOpenings(viewer, { scope, sortByFitOnly: params.sort === "fit" }), sourcePolicies(viewer)]);
  const [next, companies] = await Promise.all([suggestNextSkills(viewer, matches), companiesForViewer(viewer, matches)]);
  const names = new Map(companies.map(({ company }) => [company.id, company.name]));
  const returnTo = `/opportunities?scope=${scope}&sort=${params.sort === "fit" ? "fit" : "history"}`;
  return <><PageHeader title="Job matches">Open a role to review its requirements and track your application. The fit score shows how closely your skills and career path match the role. It is not your chance of being hired.</PageHeader>
    <PageContext selected={null} visibleJobIds={matches.slice(0, 50).map(m => m.job.id)} />
    <form className="sorting">
      <label>Source<select name="scope" defaultValue={scope} className="ml-2 rounded border p-2"><option value="morocco">Morocco</option><option value="42">42 network</option></select></label>
      <label>Order<select name="sort" defaultValue={params.sort === "fit" ? "fit" : "history"} className="ml-2 rounded border p-2"><option value="history">Fit, then hiring history</option><option value="fit">Fit only</option></select></label>
      <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Apply filters</button>
      <Link className="text-primary underline" href="/paths">Career preferences</Link>
    </form>
    {!matches.length && <p className="rounded-lg border p-6">{scope === "42" ? "No 42 network offers are available to you yet. Choose Morocco to see openings." : "No available roles match your preferences. Edit your preferences, for example internship or job. You can still build your profile."}</p>}
    {matches.length > 0 && matches.every(m => !m.met.length) && <section className="briefing">
      <h2 className="text-xl font-semibold">Personalise your matches</h2>
      <p className="mt-1">Review your projects and confirm the skills you used to improve your matches. <Link className="text-primary underline" href="/profile#manual-heading">Add a skill</Link></p>
    </section>}
    {next.length>0 && matches.some(m=>m.met.length>0) && <section className="briefing">
      <h2 className="text-xl">Focus on {next[0].skill}</h2>
      <p>{next[0].jobIds.length} eligible {next[0].jobIds.length===1?"role needs":"roles need"} this skill. <Link href="/plan" className="text-primary underline">View your action plan ↗</Link></p>
    </section>}
    <ol className="job-list">{matches.map((m,i)=><li id={m.job.id} key={m.job.id}>
      <div className="micro">{String(i+1).padStart(2,"0")} / {m.job.engagement}{m.job.isFictional?" · Fictional listing":""}</div>
      <h2><Link href={`/opportunities/${encodeURIComponent(m.job.id)}?back=${encodeURIComponent(`${returnTo}#${m.job.id}`)}`}>{m.job.title} ↗</Link></h2>
      <p className="text-muted-foreground">{names.get(m.job.companyId)} · {m.job.city??"City unspecified"}</p>
      <div className="fit">{m.fit.toFixed(1)}<small>Fit / 100</small></div>
      {m.eligibility==="needs-confirmation"?<p>Confirm eligibility with the employer.</p>:m.insufficientDetail?<p>Insufficient listing detail for ranking.</p>:null}
      <PlacementLine match={m}/>
      <details><summary>Why this match?</summary><MatchReasons match={m}/>
        <p className="text-muted-foreground">{sources.find(s=>s.id===m.job.sourceId)?.attribution??m.job.sourceId} · Last checked {m.job.lastCheckedAt.slice(0,10)}</p>
      </details>
    </li>)}</ol>
  </>;
}
