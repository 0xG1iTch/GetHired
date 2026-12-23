import type { Metadata } from "next";
import Link from "next/link";
import { CompanyLogo } from "@/components/companies/logo";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { MatchReasons } from "@/components/opportunities/match-reasons";
import { day } from "@/lib/day";
import { skillLabel } from "@/lib/skills";
import { companyCards } from "@/services/companies";
import { matching } from "@/services/matching";
import { suggestNextSkills } from "@/services/recommendations";
import { sourcePolicies } from "@/services/jobs";
import { requireViewer } from "../viewer";
export const metadata: Metadata = { title: "Live offers" };

// Real offers and demo listings are two lists, never one (SRC-34).
const lists = {
  live: { label: "Live offers", about: "Real openings in Morocco, each checked on the employer's own careers page. Fit shows how closely your skills and career path match the role. It is not your chance of being hired.",
    empty: "No live offer matches your preferences right now. Try the other type of work, internship or job, in your career preferences." },
  demo: { label: "Demo listings", about: "Fictional roles at fictional companies, to show how ranking works. There is nothing to apply to here.",
    empty: "No demo listing matches your preferences." },
  "42": { label: "42 network", about: "Offers from the 42 network, for students with a connected 42 account.", empty: "No 42 network offers are available to you yet." },
} as const;

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ sort?: string; scope?: string }> }) {
  const viewer = await requireViewer(); const params = await searchParams;
  const scope = params.scope === "42" || params.scope === "demo" ? params.scope : "live";
  const sort = params.sort === "fit" ? "fit" : "history";
  const [all, sources] = await Promise.all([matching.findOpenings(viewer, { scope: scope === "42" ? "42" : "morocco", sortByFitOnly: sort === "fit" }), sourcePolicies(viewer)]);
  const matches = scope === "42" ? all : all.filter(m => m.job.isFictional === (scope === "demo"));
  const [next, companies] = await Promise.all([suggestNextSkills(viewer, matches), companyCards(viewer, [...new Set(matches.map(m => m.job.companyId))])]);
  const company = new Map(companies.map(c => [c.id, c]));
  const returnTo = `/opportunities?scope=${scope}&sort=${sort}`;
  const text = lists[scope];
  return <><PageHeader title={text.label}>{text.about}</PageHeader>
    <PageContext selected={null} visibleJobIds={matches.slice(0, 50).map(m => m.job.id)} />
    <nav aria-label="Lists" className="flex flex-wrap gap-2">{(["live", "demo", "42"] as const).map(key =>
      <Link key={key} href={`/opportunities?scope=${key}&sort=${sort}`} aria-current={key === scope ? "page" : undefined}
        className="inline-flex min-h-11 items-center rounded-md border px-4 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">{lists[key].label}</Link>)}</nav>
    <form className="sorting">
      <input type="hidden" name="scope" value={scope} />
      <label>Order<select key={sort} name="sort" defaultValue={sort} className="ml-2 rounded border p-2"><option value="history">Fit, then hiring history</option><option value="fit">Fit only</option></select></label>
      <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Sort</button>
      <Link className="text-primary underline" href="/paths">Career preferences</Link>
    </form>
    {!matches.length && <p className="rounded-lg border p-6">{text.empty} <Link className="text-primary underline" href="/companies">Look at companies instead</Link></p>}
    {matches.length > 0 && matches.every(m => !m.met.length) && <section className="briefing">
      <h2 className="text-xl font-semibold">Personalise your matches</h2>
      <p className="mt-1">Confirm the skills your projects show, and this list is ranked for you. <Link className="text-primary underline" href="/profile">Check my skills</Link></p>
    </section>}
    {next.length>0 && matches.some(m=>m.met.length>0) && <section className="briefing">
      <h2 className="text-xl">Focus on {skillLabel(next[0].skill)}</h2>
      <p>{next[0].jobIds.length} {next[0].jobIds.length===1?"role here needs":"roles here need"} this skill. <Link href="/plan" className="text-primary underline">View your action plan ↗</Link></p>
    </section>}
    <ol className="job-list">{matches.map((m,i)=>{ const at = company.get(m.job.companyId); return <li id={m.job.id} key={m.job.id}>
      <div className="micro">{String(i+1).padStart(2,"0")} / {m.job.engagement}{m.job.isFictional?" · Fictional listing":` · Posted ${day(m.job.postedOn)}`}</div>
      <h2><Link href={`/opportunities/${encodeURIComponent(m.job.id)}?back=${encodeURIComponent(`${returnTo}#${m.job.id}`)}`}>{m.job.title} ↗</Link></h2>
      <p className="flex items-center gap-3 text-muted-foreground"><CompanyLogo name={at?.name ?? "?"} logo={at?.logo} />{at?.name} · {m.job.city??"Morocco, city not given"}</p>
      <div className="fit">{m.fit.toFixed(1)}<small>Fit / 100</small></div>
      {m.eligibility==="needs-confirmation"?<p className="mt-2">Confirm with the employer: {m.job.educationText}</p>:m.insufficientDetail?<p>Insufficient listing detail for ranking.</p>:null}
      <PlacementLine match={m}/>
      <details><summary>Why this match?</summary><MatchReasons match={m}/>
        <p className="text-muted-foreground">{sources.find(s=>s.id===m.job.sourceId)?.attribution??m.job.sourceId} · Last checked {day(m.job.lastCheckedAt)}</p>
      </details>
      {!m.job.isFictional && <a href={m.job.applyUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-primary underline">Open original offer</a>}
    </li>; })}</ol>
  </>;
}
