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
export const metadata: Metadata = { title: "Opportunities" };
export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ sort?: string; scope?: string }> }) {
  const viewer = await requireViewer(); const params = await searchParams;
  const scope = params.scope === "42" ? "42" : "morocco";
  const [matches, sources] = await Promise.all([matching.findOpenings(viewer, { scope, sortByFitOnly: params.sort === "fit" }), sourcePolicies(viewer)]);
  const [next, companies] = await Promise.all([suggestNextSkills(viewer, matches), companiesForViewer(viewer, matches)]);
  const names = new Map(companies.map(({ company }) => [company.id, company.name]));
  const returnTo = `/opportunities?scope=${scope}&sort=${params.sort === "fit" ? "fit" : "history"}`;
  return <><PageHeader title="Opportunities">Fit uses your confirmed skills and chosen path. It is not a hiring probability.</PageHeader>
    <PageContext selected={null} visibleJobIds={matches.slice(0, 50).map(m => m.job.id)} />
    <form className="mb-6 flex flex-wrap items-end gap-4">
      <label>Source<select name="scope" defaultValue={scope} className="ml-2 rounded border p-2"><option value="morocco">Morocco</option><option value="42">42 network</option></select></label>
      <label>Order<select name="sort" defaultValue={params.sort === "fit" ? "fit" : "history"} className="ml-2 rounded border p-2"><option value="history">Fit, then shared history</option><option value="fit">Fit only</option></select></label>
      <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Update list</button>
      <Link className="text-primary underline" href="/paths">Edit preferences</Link>
    </form>
    {!matches.length && <p className="rounded-lg border p-6">{scope === "42" ? "No 42 network offers are available to you yet. Choose Morocco to see openings." : "No available roles match your preferences. Edit your preferences, for example internship or job. You can still build your profile."}</p>}
    {matches.length > 0 && matches.every(m => !m.met.length) && <section className="mb-6 rounded-lg border border-primary p-5">
      <h2 className="text-xl font-semibold">Start here: confirm one skill</h2>
      <p className="mt-1">Your fit is low because you haven&apos;t confirmed a skill these roles ask for. Pick one project and say what you built. <Link className="text-primary underline" href="/profile#manual-heading">Add a skill</Link></p>
    </section>}
    {next.length > 0 && <section className="mb-6 rounded-lg border p-5">
      <h2 className="text-xl font-semibold">Your best next step</h2>
      <p className="mt-1 text-sm text-muted-foreground">These would raise your fit most. Already done one? Confirm it in <Link className="text-primary underline" href="/profile">your profile</Link>.</p>
      <ol className="mt-3 list-decimal pl-5">{next.map(n => <li key={n.skill}><strong>{n.skill}</strong>: asked by {n.jobIds.length} eligible {n.jobIds.length === 1 ? "opening" : "openings"} on your path</li>)}</ol>
    </section>}
    <ol className="divide-y border-y">{matches.map(m => <li id={m.job.id} key={m.job.id} className="flex scroll-mt-5 flex-col gap-2 py-5">
      {m.job.isFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo listing</p>}
      <h2 className="text-xl font-semibold"><Link className="text-primary underline underline-offset-4" href={`/opportunities/${encodeURIComponent(m.job.id)}?back=${encodeURIComponent(`${returnTo}#${m.job.id}`)}`}>{m.job.title}</Link></h2>
      <p>{names.get(m.job.companyId)} · {m.job.city ?? "City not specified"} · {m.job.engagement} · Fit {m.fit.toFixed(1)} / 100</p>
      <p>{m.eligibility === "needs-confirmation" ? "Needs confirmation — check the employer's eligibility requirements." : m.insufficientDetail ? "Insufficient listing detail — outside the ranked shortlist." : "Ranked using your confirmed evidence."}</p>
      <MatchReasons match={m} />
      <PlacementLine match={m} />
      <p className="text-sm text-muted-foreground">Source: {sources.find(s => s.id === m.job.sourceId)?.attribution ?? m.job.sourceId} · Last checked {m.job.lastCheckedAt.slice(0,10)}</p>
    </li>)}</ol>
  </>;
}
