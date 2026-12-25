import type { Metadata } from "next";
import Link from "next/link";
import { PageContext } from "@/components/chat/page-context";
import { AskBars } from "@/components/companies/asks";
import { ResearchItem } from "@/components/market/research";
import { PageHeader } from "@/components/shell/page-header";
import { Note } from "@/components/shell/note";
import { Button } from "@/components/ui/button";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { asks, countMarket, daysBefore, moves, periods, posted, rising, rolesAsked, type By, type Count } from "@/lib/market";
import { researchKinds } from "@/lib/research";
import { skillLabel } from "@/lib/skills";
import { evidence } from "@/services/evidence";
import { liveOffers } from "@/services/jobs";
import { marketBefore, recentOffers } from "@/services/market";
import { listResearch } from "@/services/research";
import { showsOf } from "@/services/roles";
import { requireViewer } from "../viewer";
import "@/components/market/market.css";

export const metadata: Metadata = { title: "Job market" };

const short = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const plural = (n: number) => `${n} ${n === 1 ? "offer" : "offers"}`;
const label = (kind: Count["kind"], what: string) => kind === "skill" ? skillLabel(what) : kind === "field" ? fieldLabels[what as keyof typeof fieldLabels] ?? what : what;

// UX-99. Counted from the real offers each time the page opens. The history is one saved count per day, written after each check of the job sites.
export default async function MarketPage({ searchParams }: { searchParams: Promise<{ by?: string }> }) {
  const viewer = await requireViewer(), { by: asked } = await searchParams, by: By = asked === "day" || asked === "month" ? asked : "week", period = periods[by];
  const today = new Date().toISOString().slice(0, 10), target = daysBefore(today, period.days);
  const [live, recent, before, rows, research] = await Promise.all([liveOffers(viewer), recentOffers(viewer), marketBefore(viewer, target).catch(() => null), evidence.listEvidence(viewer), listResearch(viewer).catch(() => null)]);
  const shown = new Set(showsOf(rows).keys());
  const studies = <section id="research" className="market-card" aria-labelledby="research-title"><h2 id="research-title">What research says about Morocco</h2>
    <p>Published studies, not our offers. Each one names its source and the age of its data.</p>
    {research?.length ? (["figure", "news", "resource"] as const).map((kind) => { const all = research.filter((r) => r.kind === kind); return all.length > 0 && <div key={kind} className="mt-5">{kind !== "figure" && <h3 className="font-semibold">{researchKinds[kind]}{kind === "resource" && "s"}</h3>}
      <div className="research-grid">{all.map((item) => <ResearchItem key={item.id} item={item} shown={shown} />)}</div></div>; }) : <p>{research ? "No study is published here yet." : "We couldn't load the studies. Open this page again in a minute."}</p>}</section>;
  if (!live.length) return <><PageHeader title="Job market" /><Note title="No live offer right now" href="/opportunities" action="Back to Live offers" />{studies}</>;
  const now = countMarket(live), columns = posted(recent, by, today), most = Math.max(1, ...columns.map((c) => c.offers)), up = rising(recent, today), top = asks(live).slice(0, 10), have = top.filter((a) => shown.has(a.skill)), next = top.find((a) => !shown.has(a.skill));
  const moved = before?.day ? (["skill", "field", "city"] as const).map((kind) => ({ kind, all: moves(now, before.counts, kind).slice(0, 5) })).filter((m) => m.all.length > 0) : [];
  const total = before?.day ? live.length - (before.counts.find((c) => c.kind === "all")?.offers ?? 0) : null, last = columns.at(-1)!, previous = columns.at(-2)!;
  const interns = live.filter((j) => j.engagement === "internship").length, kinds = rolesAsked(live).slice(0, 6), cities = now.filter((c) => c.kind === "city").toSorted((a, b) => b.offers - a.offers).slice(0, 5);
  const bars = (all: { key: string; href: string; name: string; offers: number }[]) => <ul className="market-bars">{all.map((b) => <li key={b.key}><Link href={b.href}>{b.name}</Link><i style={{ "--share": `${(b.offers / all[0].offers) * 100}%` } as React.CSSProperties} /><small>{b.offers}</small></li>)}</ul>;
  return <>
    <PageHeader title="Job market" action={<Button asChild variant="outline" className="h-11 px-5"><Link href="/opportunities/map">See the map</Link></Button>}>What employers in Morocco ask for: the live offers, read 4 times a day, and what published research says.</PageHeader>
    <PageContext selected={null} visibleJobIds={live.slice(0, 50).map((j) => j.id)} label={`the job market, ${plural(live.length)}`} />
    <div className="market">
      <section className="market-now" aria-labelledby="posted">
        <dl><div><dt>live offers</dt><dd>{live.length}</dd></div><div><dt>companies hiring</dt><dd>{new Set(live.map((j) => j.companyId)).size}</dd></div><div><dt>internships</dt><dd>{interns}</dd></div><div><dt>jobs</dt><dd>{live.length - interns}</dd></div></dl>
        <div className="market-head"><h2 id="posted">New offers by {by}</h2><nav aria-label="Period">{(Object.keys(periods) as By[]).map((key) => <Link key={key} href={`/market?by=${key}`} scroll={false} aria-current={key === by ? "page" : undefined}>{periods[key].label}</Link>)}</nav></div>
        <ol key={by} className="market-columns" style={{ "--columns": columns.length } as React.CSSProperties}>{columns.map((c, i) => { const when = c.from === c.to ? short(c.to) : `${short(c.from)} to ${short(c.to)}`; return <li key={c.to} data-last={c === last || undefined} title={`${when}: ${plural(c.offers)}`}>
          <b>{c.offers || ""}</b><i style={{ "--share": `${(c.offers / most) * 100}%`, animationDelay: `${i * 45}ms` } as React.CSSProperties} /><small>{short(c.to)}</small><span className="sr-only">{when}: {plural(c.offers)}</span></li>; })}</ol>
        <p>{last.offers === previous.offers ? `${plural(last.offers)} in the last ${by}, the same as the ${by} before.` : `${plural(last.offers)} in the last ${by}, ${Math.abs(last.offers - previous.offers)} ${last.offers > previous.offers ? "more" : "fewer"} than the ${by} before.`} By the date the employer posted it. Offers that closed before we knew them are missing, so older columns can look small.</p>
      </section>
      <section className="market-card" aria-labelledby="moved"><h2 id="moved">What moved since {before?.day ? (before.day === target ? period.before : short(before.day)) : period.before}</h2>
        {before?.day ? <><p>{total === 0 ? "As many live offers as then." : `${Math.abs(total!)} ${total! > 0 ? "more" : "fewer"} live offers than then.`}</p>
          {moved.length > 0 ? <div className="market-moves">{moved.map(({ kind, all }) => <div key={kind}><h3>{{ skill: "Skills", field: "Kinds of work", city: "Cities" }[kind]}</h3><ul>{all.map((m) => <li key={m.what} data-up={m.by > 0 || undefined}><span>{label(kind, m.what)}</span><b>{m.by > 0 ? `▲ ${m.by} more` : `▼ ${-m.by} fewer`}</b><small>now {m.offers}</small></li>)}</ul></div>)}</div> : <p>Skills, kinds of work and cities didn&apos;t move.</p>}</>
          : <p>{before?.since ? `We save the market once a day since ${day(before.since)}. This comparison starts on ${day(daysBefore(before.since, -period.days))}.` : "We save the market once a day, after the next check of the job sites. The first comparison comes a day later."}</p>}
        {up.length > 0 && <p className="mt-3"><strong>Asked for more in the last 3 weeks:</strong> {up.map((a) => skillLabel(a.skill)).join(", ")}.</p>}</section>
      <section className="market-card" aria-labelledby="skills"><h2 id="skills">Skills they ask for</h2><p>You show {have.length} of the {top.length} skills asked most.{next && <> The next one to prove is <strong>{skillLabel(next.skill)}</strong>, in {next.offers} of {plural(live.length)}.</>} Choose one to see its offers.</p><AskBars asks={asks(live)} of={live.length} shown={shown} max={10} /></section>
      <div className="market-two">
        <section className="market-card" aria-labelledby="kinds"><h2 id="kinds">Kinds of work</h2>{bars(kinds.map(({ role, offers }) => ({ key: role.id, href: `/roadmap/${role.id}`, name: role.title, offers })))}</section>
        <section className="market-card" aria-labelledby="cities"><h2 id="cities">Cities</h2>{bars(cities.map((c) => ({ key: c.what, href: "/opportunities/map", name: c.what, offers: c.offers })))}</section>
      </div>
      {studies}
    </div>
  </>;
}
