import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Search, MapPin, X } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { PageHeader } from "@/components/shell/page-header";
import { PageContext } from "@/components/chat/page-context";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { studyAdvice } from "@/lib/opportunity-advice";
import { FitBreakdown, FitNumber } from "@/components/opportunities/fit";
import { ProofSummary } from "@/components/opportunities/proof-list";
import { Note } from "@/components/shell/note";
import { filterOffers, type Since, sinces, sortOf, sorts } from "@/lib/offer-filter";
import { hasWords } from "@/lib/search";
import { day } from "@/lib/day";
import { jobNameIn } from "@/lib/job-names";
import { roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { companyCards } from "@/services/companies";
import { matching } from "@/services/matching";
import { whyNext } from "@/lib/career";
import { readCareer } from "@/services/career";
import { LiveIntra } from "@/components/opportunities/live-intra";
import { getServerEnv } from "@/lib/env";
import { sourcePolicies } from "@/services/jobs";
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
  live: { label: "Live offers", about: "Find worldwide student openings in the 42 Intra tab. The score compares your skills with each offer. It is not your chance of being hired.",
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

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ sort?: string; intra?: string; scope?: string; offer?: string; q?: string | string[]; show?: string; field?: string; since?: string }> }) {
  const viewer = await requireViewer(); const params = await searchParams;
  const settings = await readSettings(viewer), asked = params.scope === "demo" && !settings.demo ? "live" : params.scope; // an old link to the demo list, switched off
  const scope = asked === "morocco" || asked === "42" || asked === "demo" || asked === "mine" ? asked : "live";
  const sort = sortOf(params.sort), role = roleById(params.field ?? "")?.id ?? "", since = (typeof params.since === "string" && params.since in sinces ? params.since : "") as Since | "";
  const env = getServerEnv();
  const hasOAuth = Boolean(env.APP_URL && env.FORTYTWO_CLIENT_ID && env.FORTYTWO_CLIENT_SECRET);
  const tabs = (<nav aria-label="Lists" className="tabs">{(["live", "42", "morocco", "mine", "demo"] as const).filter(key => key !== "demo" || settings.demo).map(key =>
      key === "42" && scope !== "42" && viewer.has42 && hasOAuth
        ? <a key={key} href="/api/connect/42?from=live42">{lists[key].label}</a>
        : <Link key={key} href={`/opportunities?scope=${key}&sort=${sort}`} aria-current={key === scope ? "page" : undefined}>{lists[key].label}<Pending /></Link>)}</nav>);
  if (scope === "42") {
    return <>
      <PageHeader title={lists["42"].label}>{lists["42"].about}</PageHeader>
      <PageContext selected={null} visibleJobIds={[]} label="Private 42 Intra view" />
      {tabs}
      <LiveIntra connected={viewer.has42} status={params.intra} hasOAuth={hasOAuth} />
    </>;
  }
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const [check, rows, all, sources, submissions] = await Promise.all([scope === "live" ? lastCheck(viewer).catch(() => null) : null, evidence.listEvidence(viewer), matching.findOpenings(viewer, { scope: scope === "live" ? undefined : "morocco", sortByFitOnly: sort === "fit" }), sourcePolicies(viewer), mySubmissions(viewer)]);
  const listed = all.filter(m => scope === "mine" ? submissions.has(m.job.id) : m.job.isFictional === (scope === "demo") && m.job.sourceId !== OWN_SOURCE);
  const [{ plan: next, preferences }, companies] = await Promise.all([readCareer(viewer), companyCards(viewer, [...new Set(listed.map(m => m.job.companyId))])]);
  const company = new Map(companies.map(c => [c.id, c]));
  const searched = q ? listed.filter(({ job }) => hasWords([job.title, company.get(job.companyId)?.name, job.city, ...[...job.requiredSkills, ...job.tasks, ...job.preferredSkills].map(skillLabel)].join(" | "), q)) : listed;
  const { found: matches, ...choices } = filterOffers(searched, { role, since, sort });
  const link = (change: { q?: string; field?: string; since?: string; show?: string }) => `/opportunities?${new URLSearchParams(Object.entries({ scope, sort, q, field: role, since, ...change }).filter(([, value]) => value))}`;
  const active = [q && { name: `“${q}”`, href: link({ q: "" }) }, role && { name: roleById(role)!.title, href: link({ field: "" }) }, since && { name: sinces[since], href: link({ since: "" }) }].filter((one) => !!one);
  const visible = Math.max(PAGE, Math.min(500, Number(params.show) || PAGE));
  const returnTo = link({ show: visible > PAGE ? String(visible) : "" });
  const text = lists[scope], kind = scope === "live" ? preferences.engagement : "offer";
  const confirmed = rows.some(r => r.status === "confirmed");
  return <><PageHeader title={text.label} action={(scope === "live" || scope === "mine") && <div className="flex flex-wrap gap-2">{scope === "live" && <Button asChild className="h-11 px-5"><Link href="/opportunities/map"><MapPin size={17} aria-hidden="true" />See the map</Link></Button>}<Button asChild variant="outline" className="h-11 px-5"><Link href="/opportunities/new">Add an offer</Link></Button></div>}>{text.about}</PageHeader>
    <PageContext selected={null} visibleJobIds={matches.slice(0, 50).map(m => m.job.id)} label={`${matches.length} ${matches.length === 1 ? "offer" : "offers"} on this page`} />
    {tabs}
    {params.offer === "deleted" && <p role="status" className="mt-4">Offer deleted.</p>}{params.offer === "gone" && <p role="alert" className="mt-4">That offer changed in the meantime, so nothing was done.</p>}
    <FilterForm action="/opportunities" values={{ q, sort, field: role, since }} className="offer-search">
      <input type="hidden" name="scope" value={scope} />
      <label className="offer-query"><span className="sr-only">Search</span><Search size={17} aria-hidden="true" /><input name="q" type="search" defaultValue={q} placeholder="Role, company, skill, city" /></label>
      <label><span>Field</span><select name="field" defaultValue={role} data-on={role ? "" : undefined}><option value="">All fields</option>{choices.roles.map((one) => <option key={one.id} value={one.id}>{one.title} ({one.count})</option>)}</select></label>
      <label><span>Date posted</span><select name="since" defaultValue={since} data-on={since ? "" : undefined}><option value="">Any time</option>{choices.sinces.map((one) => <option key={one.id} value={one.id} disabled={!one.count && one.id !== since}>{one.title} ({one.count})</option>)}</select></label>
      <label><span>Sort by</span><select name="sort" defaultValue={sort}>{Object.entries(sorts).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
    </FilterForm>
    <p className="offer-status">{!active.length && matches.length > 0 && <>{matches.length} {kind}{matches.length === 1 ? "" : "s"}, {sort === "date" ? "newest first, for your" : "ranked for your"} <Link href="/settings/career">career preferences</Link>.{scope === "live" && ` ${kind === "internship" ? "Jobs" : "Internships"} are hidden.`}</>}</p>
    {active.length > 0 && <div className="offer-active"><p role="status"><b>{matches.length}</b> of {listed.length} {listed.length === 1 ? "offer" : "offers"}</p>
      {active.map((one) => <Link key={one.name} href={one.href} scroll={false} aria-label={`Remove ${one.name}`}>{one.name}<X size={15} aria-hidden="true" /><Pending /></Link>)}
      {active.length > 1 && <Link href={link({ q: "", field: "", since: "" })} scroll={false} data-clear="">Clear all<Pending /></Link>}</div>}
    {!matches.length && !active.length && <Note title={scope === "mine" ? "You haven't added an offer yet" : "Nothing to show here right now"} href={{ morocco: "/settings/career", mine: "/opportunities/new", live: "/settings/career", demo: "/settings/career" }[scope]} action={{ morocco: "Change my career preferences", mine: "Add an offer", live: "Change my career preferences", demo: "Change my career preferences" }[scope]}>{text.empty}</Note>}
    {matches.length > 0 && !confirmed && <section className="tip">
      <h2>Start with your skills</h2>
      <p className="mt-1">Nothing is compared yet. Confirm the skills your projects show, and this list is ranked for you. <Link className="text-primary underline" href="/settings/projects">Check my skills</Link></p>
    </section>}
    {confirmed && matches.some(provisional) && <section className="tip">
      <h2>Your scores are provisional</h2>
      <p>They compare your skills with each listing, but you haven&apos;t chosen a career path yet. Choosing one ranks this list for the work you want. <Link href="/roadmap" className="text-primary underline">Choose a career path</Link></p>
    </section>}
    {scope === "live" && matches.length > 0 && confirmed && next.length>0 && !matches.some(provisional) && <section className="tip">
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
        {m.job.educationText && <p className="mt-2 border-l-2 border-[var(--hot)] pl-2 text-sm font-medium">{studyAdvice(m.job.educationText)?.label}</p>}
        {scope === "mine" && <p className="font-medium">{{ private: "Only you see it", waiting: "Waiting for a reviewer", refused: "Not shared", published: "Shared with 1337 students" }[submissions.get(m.job.id)?.status ?? "private"]}</p>}
        <ProofSummary {...roleProof(m.job, rows, [])} bonus={m.job.preferredSkills}/>
        {m.placement.visible && <PlacementLine match={m}/>}
      </div>
      <div className="job-fit">{confirmed && sort !== "date" && <small>No. {i+1}</small>}{confirmed ? <FitNumber match={m}/> : <small>Not compared yet</small>}</div>
      <div className="job-actions">
        {!m.job.isFictional && (emailRoute(m.job.applyUrl) ? <Link href={`/opportunities/${encodeURIComponent(m.job.id)}#apply`}>Apply by email</Link>
          : <a href={m.job.applyUrl} target="_blank" rel="noreferrer" data-use="apply">Open original offer <ExternalLink size={14} className="ml-1 inline" aria-hidden="true" /></a>)}
        <details><summary>What makes this score</summary><FitBreakdown match={m}/>
          {!m.placement.visible && <><PlacementLine match={m}/><p className="text-muted-foreground">We show how many 1337 students worked somewhere only from 3 students.</p></>}
          <p className="text-muted-foreground">{sources.find(s=>s.id===m.job.sourceId)?.attribution??m.job.sourceId} · Last checked {day(m.job.lastCheckedAt)}</p>
        </details>
      </div>
    </li>; })}</ol>
    {matches.length > visible && <p className="mt-6"><Button asChild variant="outline" className="h-11 px-5"><Link scroll={false} href={link({ show: String(visible + PAGE * 2) })}>Show more, {matches.length - visible} left</Link></Button></p>}
    {check && <p className="offer-status">We read {check.boards} employers&apos; own job pages, and students add offers too. Last check {day(check.finished_at)} at {clock(check.finished_at)}: {check.added} new, {check.closed} closed.</p>}
  </>;
}
