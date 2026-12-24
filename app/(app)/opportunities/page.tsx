import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Search, MapPin } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { FitBreakdown, FitNumber } from "@/components/opportunities/fit";
import { ProofSummary } from "@/components/opportunities/proof-list";
import { Note } from "@/components/shell/note";
import { hasWords } from "@/lib/search";
import { day } from "@/lib/day";
import { jobNameIn } from "@/lib/job-names";
import { roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { companyCards } from "@/services/companies";
import { matching } from "@/services/matching";
import { whyNext } from "@/lib/career";
import { readCareer } from "@/services/career";
import { intraEnabled, sourcePolicies } from "@/services/jobs";
import { evidence } from "@/services/evidence";
import { mySubmissions } from "@/services/offers";
import { roleProof } from "@/services/ranking";
import { provisional } from "@/lib/fit";
import { emailRoute } from "@/lib/apply";
import { byStudent, OWN_SOURCE } from "@/lib/offers";
import { lastCheck } from "@/services/offer-check";
import { readSettings } from "@/services/settings";
import { Button } from "@/components/ui/button";
import { DemoMark } from "@/components/ui/marks";
import { requireViewer } from "../viewer";
export const metadata: Metadata = { title: "Live offers" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

// Real offers and demo listings are two lists, never one (SRC-34).
const lists = {
  live: { label: "Live offers", about: "Moroccan openings and worldwide 42 offers available to your account. The score compares your skills with each offer. It is not your chance of being hired.",
    empty: "You see internships or jobs, depending on your career preferences. Switch to the other one to see more." },
  morocco: { label: "Morocco", about: "Moroccan listings outside the 42 network.", empty: "No Moroccan listings match your career preferences." },
  mine: { label: "Added by me", about: "Offers you found somewhere else. Only you see this list, and you decide which ones to share.",
    empty: "Found an offer on LinkedIn, in a group or from a friend? Paste its text and the AI fills in the form for you." },
  demo: { label: "Demo listings", about: "Fictional roles at fictional companies, to show how ranking works. There is nothing to apply to here.",
    empty: "Every demo listing is outside your career preferences." },
  "42": { label: "42 Intra", about: "Worldwide offers available through your student account.", empty: "" },
} as const;

const PAGE = 20;
const old = (iso: string) => Date.now() - Date.parse(iso) > 60 * 864e5; // an offer can stay open for months, so an old date says when we last saw it
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ sort?: string; intra?: string; scope?: string; offer?: string; q?: string | string[]; show?: string }> }) {
  const viewer = await requireViewer(); const params = await searchParams;
  const settings = await readSettings(viewer), asked = params.scope === "demo" && !settings.demo ? "live" : params.scope; // an old link to the demo list, switched off
  const scope = asked === "morocco" || asked === "42" || asked === "demo" || asked === "mine" ? asked : "live";
  const sort = params.sort === "fit" ? "fit" : "history";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const [check, rows, all, sources, submissions] = await Promise.all([scope === "live" ? lastCheck(viewer).catch(() => null) : null, evidence.listEvidence(viewer), matching.findOpenings(viewer, { scope: scope === "live" ? undefined : scope === "42" ? "42" : "morocco", sortByFitOnly: sort === "fit" }), sourcePolicies(viewer), mySubmissions(viewer)]);
  const listed = scope === "42" ? all : all.filter(m => scope === "mine" ? submissions.has(m.job.id) : m.job.isFictional === (scope === "demo") && m.job.sourceId !== OWN_SOURCE);
  const [{ plan: next, preferences }, companies] = await Promise.all([readCareer(viewer), companyCards(viewer, [...new Set(listed.map(m => m.job.companyId))])]);
  const company = new Map(companies.map(c => [c.id, c]));
  const matches = q ? listed.filter(({ job }) => hasWords([job.title, company.get(job.companyId)?.name, job.city, ...[...job.requiredSkills, ...job.tasks, ...job.preferredSkills].map(skillLabel)].join(" | "), q)) : listed;
  const visible = Math.max(PAGE, Math.min(500, Number(params.show) || PAGE));
  const returnTo = `/opportunities?${new URLSearchParams({ scope, sort, ...(q && { q }), ...(visible > PAGE && { show: String(visible) }) })}`;
  const text = lists[scope], kind = scope === "live" ? preferences.engagement : "offer";
  const confirmed = rows.some(r => r.status === "confirmed");
  return <><PageHeader title={text.label} action={(scope === "live" || scope === "mine") && <div className="flex flex-wrap gap-2">{scope === "live" && <Button asChild className="h-11 px-5"><Link href="/opportunities/map"><MapPin size={17} aria-hidden="true" />See the map</Link></Button>}<Button asChild variant="outline" className="h-11 px-5"><Link href="/opportunities/new">Add an offer</Link></Button></div>}>{text.about}</PageHeader>
    <PageContext selected={null} visibleJobIds={matches.slice(0, 50).map(m => m.job.id)} label={`${matches.length} ${matches.length === 1 ? "offer" : "offers"} on this page`} />
    <nav aria-label="Lists" className="tabs">{(["live", "42", "morocco", "mine", "demo"] as const).filter(key => key !== "demo" || settings.demo).map(key =>
      <Link key={key} href={`/opportunities?scope=${key}&sort=${sort}`} aria-current={key === scope ? "page" : undefined}>{lists[key].label}<Pending /></Link>)}</nav>
    {scope === "live" && !intraEnabled(sources) && <p className="offer-status">
      Intra sync is off. <a className="inline-flex items-center gap-1 underline" href="https://companies.intra.42.fr/offers" target="_blank" rel="noreferrer">Browse worldwide offers on 42 Intra <ExternalLink size={14}/></a>
    </p>}
    {params.offer === "deleted" && <p role="status" className="mt-4">Offer deleted.</p>}{params.offer === "gone" && <p role="alert" className="mt-4">That offer changed in the meantime, so nothing was done.</p>}
    <FilterForm action="/opportunities" values={{ q, sort }} className="offer-search">
      <input type="hidden" name="scope" value={scope} />
      <label className="offer-query"><span className="sr-only">Search</span><Search size={17} aria-hidden="true" /><input name="q" type="search" defaultValue={q} placeholder="Role, company, skill, city" /></label>
      <label><span className="sr-only">Order</span><select name="sort" defaultValue={sort}><option value="history">Best fit, then 1337 history</option><option value="fit">Best fit only</option></select></label>
    </FilterForm>
    <p className="offer-status">{!q && matches.length > 0 && <>{matches.length} {kind}{matches.length === 1 ? "" : "s"}, ranked for your <Link href="/settings/career">career preferences</Link>.{scope === "live" && ` ${kind === "internship" ? "Jobs" : "Internships"} are hidden.`}</>}</p>
    {q && <p role="status" className="mt-4">{matches.length} of {listed.length} {listed.length === 1 ? "offer matches" : "offers match"} “{q}”. <Link href={`/opportunities?scope=${scope}&sort=${sort}`} className="text-primary underline">Clear the search<Pending /></Link></p>}
    {scope === "42" && <section className="tip">
      <h2>42 Intra access</h2>
      {params.intra === "failed" || params.intra === "unavailable" ? <p role="alert">Couldn’t reconnect to 42. Try again or open Intra directly.</p> : null}
      {!intraEnabled(sources) ? <p>Offer sync is currently off. You can still browse opportunities directly on Intra.</p>
        : !viewer.has42 ? <p>Connect your 42 account to check which offers you can access.</p>
        : <p>{!listed.length && "No reviewed offers are available for your current access and career preferences. "}Access lasts 15 minutes. Refresh to check again.</p>}
      <div className="mt-3 flex flex-wrap gap-4">
        {intraEnabled(sources) && <a href="/api/connect/42?from=offers" className="solid">{viewer.has42 ? "Refresh 42 offers" : "Connect 42"}</a>}
        <a className="inline-flex items-center gap-2 underline" href="https://companies.intra.42.fr/offers" target="_blank" rel="noreferrer">Browse on Intra <ExternalLink size={15}/></a>
      </div>
    </section>}
    {scope !== "42" && !matches.length && !q && <Note title={scope === "mine" ? "You haven't added an offer yet" : "Nothing to show here right now"} href={{ morocco: "/settings/career", mine: "/opportunities/new", live: "/settings/career", demo: "/settings/career" }[scope]} action={{ morocco: "Change my career preferences", mine: "Add an offer", live: "Change my career preferences", demo: "Change my career preferences" }[scope]}>{text.empty}</Note>}
    {matches.length > 0 && !confirmed && <section className="tip">
      <h2>Start with your skills</h2>
      <p className="mt-1">Nothing is compared yet. Confirm the skills your projects show, and this list is ranked for you. <Link className="text-primary underline" href="/settings/projects">Check my skills</Link></p>
    </section>}
    {confirmed && matches.some(provisional) && <section className="tip">
      <h2>Your scores are provisional</h2>
      <p>They compare your skills with each listing, but you haven&apos;t chosen a career path yet. Choosing one ranks this list for the work you want. <Link href="/roadmap" className="text-primary underline">Choose a career path</Link></p>
    </section>}
    {confirmed && next.length>0 && !matches.some(provisional) && <section className="tip">
      <h2>Learn {skillLabel(next[0].skill)} next</h2>
      <p>{whyNext(next[0])} <Link href="/roadmap#next" className="text-primary underline">See how to practise it</Link></p>
    </section>}
    <ol className="job-list">{matches.slice(0, visible).map((m,i)=>{ const at = company.get(m.job.companyId), name = jobNameIn(m.job.title); return <li id={m.job.id} key={m.job.id} className="boxed">
      <CompanyLogo name={at?.name ?? "?"} logo={at?.logo} />
      <div className="job-main">
        <h2><Link className="underline decoration-1 underline-offset-4" href={`/opportunities/${encodeURIComponent(m.job.id)}?back=${encodeURIComponent(`${returnTo}#${m.job.id}`)}`}>{m.job.title}</Link></h2>
        {name && name.id !== "software-engineer" && <p className="text-sm">In plain words: <b className="font-semibold">{name.mix.map((id) => roleById(id)!.title).join(" + ")}</b></p>}
        <p className="job-meta">{m.job.isFictional && <DemoMark />}{at?.name} · {m.job.sourceId === "intra-offers" ? ["42 Intra", m.job.city, m.job.country].filter(Boolean).join(" · ") : m.job.city??"Morocco, city not given"}</p>
        <p className="job-meta"><span className="capitalize">{m.job.engagement}</span>{m.job.minYears ? ` · ${m.job.minYears}+ years` : ""}{m.job.isFictional ? "" : ` · ${byStudent(m.job.sourceId) ? "Added" : "Posted"} ${day(m.job.postedOn)}${!byStudent(m.job.sourceId) && old(m.job.postedOn) ? `, still listed on ${day(m.job.lastCheckedAt)}` : ""}`}</p>
        {scope === "mine" && <p className="font-medium">{{ private: "Only you see it", waiting: "Waiting for a reviewer", refused: "Not shared", published: "Shared with 1337 students" }[submissions.get(m.job.id)?.status ?? "private"]}</p>}
        <ProofSummary {...roleProof(m.job, rows, [])} bonus={m.job.preferredSkills}/>
        {m.placement.visible && <PlacementLine match={m}/>}
      </div>
      <div className="job-fit">{confirmed && <small>No. {i+1}</small>}{confirmed ? <FitNumber match={m}/> : <small>Not compared yet</small>}</div>
      <div className="job-actions">
        {!m.job.isFictional && (emailRoute(m.job.applyUrl) ? <Link href={`/opportunities/${encodeURIComponent(m.job.id)}#apply`}>Apply by email</Link>
          : <a href={m.job.applyUrl} target="_blank" rel="noreferrer" data-use="apply">Open original offer <ExternalLink size={14} className="ml-1 inline" aria-hidden="true" /></a>)}
        <details><summary>What makes this score</summary><FitBreakdown match={m}/>
          {!m.placement.visible && <><PlacementLine match={m}/><p className="text-muted-foreground">We show how many 1337 students worked somewhere only from 3 students.</p></>}
          <p className="text-muted-foreground">{sources.find(s=>s.id===m.job.sourceId)?.attribution??m.job.sourceId} · Last checked {day(m.job.lastCheckedAt)}</p>
        </details>
      </div>
    </li>; })}</ol>
    {matches.length > visible && <p className="mt-6"><Button asChild variant="outline" className="h-11 px-5"><Link scroll={false} href={`/opportunities?${new URLSearchParams({ scope, sort, ...(q && { q }), show: String(visible + PAGE * 2) })}`}>Show more, {matches.length - visible} left</Link></Button></p>}
    {check && <p className="offer-status">We read {check.boards} employers&apos; own job pages, and students add offers too. Last check {day(check.finished_at)} at {clock(check.finished_at)}: {check.added} new, {check.closed} closed.</p>}
  </>;
}
