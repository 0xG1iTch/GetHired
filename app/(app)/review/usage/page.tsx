import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewTabs } from "@/components/review/tabs";
import { PageHeader } from "@/components/shell/page-header";
import "@/components/market/market.css";
import "@/components/review/usage.css";
import { day } from "@/lib/day";
import { skillLabel } from "@/lib/skills";
import { actions, feedbackKinds, feedbackStatus } from "@/lib/usage";
import { readFeedback, usage } from "@/services/admin-usage";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "How students use the app" };

const short = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
/** The first ones in view, and all the others one tap away: nothing is cut. */
const Rest = ({ n, children }: { n: number; children: React.ReactNode }) => n > 0 && <details className="more"><summary>Show {n} more</summary>{children}</details>;
const FIRST = 6;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const spans = [[7, "7 days"], [28, "4 weeks"], [90, "3 months"]] as const;
type Bar = { name: string; n: number; href?: string };
function Bars({ id, title, note, unit, all, none }: { id: string; title: string; note?: string; unit: [string, string]; all: Bar[]; none: string }) {
  const most = Math.max(1, ...all.map((b) => b.n)), row = (b: Bar) => <li key={b.name} title={`${b.name}: ${many(b.n, ...unit)}`}>{b.href ? <Link href={b.href}>{b.name}</Link> : <span>{b.name}</span>}<i style={{ "--share": `${(b.n / most) * 100}%` } as React.CSSProperties} /><small>{b.n}<span className="sr-only"> {b.n === 1 ? unit[0] : unit[1]}</span></small></li>;
  return <section className="market-card" aria-labelledby={id}><h2 id={id}>{title}</h2>{note && all.length > 0 && <p>{note}</p>}
    {all.length ? <><ul className="market-bars">{all.slice(0, FIRST).map(row)}</ul><Rest n={all.length - FIRST}><ul className="market-bars">{all.slice(FIRST).map(row)}</ul></Rest></> : <p>{none}</p>}</section>;
}

// UX-101. The same numbers as the connector's usage tool, from the same service. Counts only: nothing here can say who.
export default async function UsagePage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.isReviewer) notFound();
  const { days: asked } = await searchParams;
  const days = spans.find(([n]) => String(n) === asked)?.[0] ?? 7, [use, said] = await Promise.all([usage(viewer, days), readFeedback(viewer, "all", Infinity)]);
  const best = Math.max(0, ...use.by_day.map((d) => d.people)), before = use.visits.period_before.pages_opened, opened = use.visits.pages_opened, more = opened - before, start = use.by_day.find((d) => d.people > 0)?.day;
  const dense = days > 7, peak = use.by_day.findLastIndex((d) => d.people === best), few = "It shows from 3 people on the same day, so a number never points at one student.", people: [string, string] = ["person", "people"], students: [string, string] = ["student", "students"], times: [string, string] = ["time", "times"];
  const back = use.come_back_to.filter((p) => p.times_per_person >= 2).slice(0, 3), used = use.features_students_use, wants = use.preferences;
  const wish = (all: { label: string; students: number }[]) => all.map((w) => ({ name: w.label, n: w.students }));
  const signal = (s: (typeof use.signals)[number]) => <li key={s.do}><strong>{s.do}</strong><span>{s.why}</span></li>;
  const message = (f: (typeof said.items)[number]) => <li key={f.id}><small>{feedbackKinds[f.kind]}, {day(f.sent_on)}</small><p>{f.text}</p><small>{f.status === "new" ? "Waiting for an answer. Answer it from the admin connector." : [feedbackStatus[f.status], f.answer].filter(Boolean).join(" ")}</small></li>;
  return <>
    <PageHeader title="Review">What students open, look for and tell us, as counts. Nobody can be recognised here.</PageHeader>
    <ReviewTabs on="usage" />
    <div className="market">
      <section className="market-now" aria-labelledby="visits">
        <dl><div><dt>people on the best day</dt><dd>{best}</dd></div><div><dt>{opened === 1 ? "page opened" : "pages opened"}</dt><dd>{opened}</dd></div><div><dt>employer sites opened</dt><dd>{use.actions.find((a) => a.action === actions.apply)?.times ?? 0}</dd></div><div><dt>new messages to read</dt><dd>{Object.values(said.new).reduce((a, b) => a + b, 0)}</dd></div></dl>
        <div className="market-head"><h2 id="visits">People each day</h2><nav aria-label="Period">{spans.map(([n, label]) => <Link key={n} href={`/review/usage?days=${n}`} scroll={false} aria-current={n === days ? "page" : undefined}>{label}</Link>)}</nav></div>
        {best > 0 && <ol key={days} className="market-columns" data-dense={dense ? days : undefined} style={{ "--columns": days } as React.CSSProperties}>{use.by_day.map((d, i, all) => <li key={d.day} data-last={i === all.length - 1 || undefined} data-tick={(all.length - 1 - i) % (days > 28 ? 21 : 7) === 0 || undefined} data-mark={i === peak || (i === all.length - 1 && i - peak > days / 10) || undefined} title={`${short(d.day)}: ${many(d.people, ...people)}, ${many(d.pages, "page")}`}>
          <b>{d.people || ""}</b><i style={{ "--share": `${(d.people / best) * 100}%`, animationDelay: `${(i * 315) / days}ms` } as React.CSSProperties} /><small>{short(d.day)}</small><span className="sr-only">{short(d.day)}: {many(d.people, ...people)}, {many(d.pages, "page")}</span></li>)}</ol>}
        <p>{!best ? "No visit counted in this period yet. We count from the day this page went live, and reviewers' own visits are left out."
          : <>{before > 0 ? `${many(opened, "page")} opened, ${more === 0 ? "as many as" : `${Math.abs(more)} ${more > 0 ? "more" : "fewer"} than`} in the ${days} days before.` : `Counted since ${day(start!)}, so there is nothing to compare with yet.`} A phone and a laptop count as two people. Reviewers&apos; own visits are left out.</>}</p>
      </section>
      <section className="market-card" aria-labelledby="next"><h2 id="next">What to improve next</h2>
        {use.signals.length ? <><p>Simple rules on the counts below, not a prediction.</p><ol className="use-next">{use.signals.slice(0, 5).map(signal)}</ol><Rest n={use.signals.length - 5}><ol className="use-next" style={{ counterReset: "next 5" }}>{use.signals.slice(5).map(signal)}</ol></Rest></> : <p>Nothing stands out yet. This list needs more visits.</p>}</section>
      <div className="market-two">
        <Bars id="pages" title="Pages they open" unit={times} note={back.length ? `They come back most to ${back.map((p) => p.page).join(", ")}.` : "How many times each page was opened."} all={use.pages.toSorted((a, b) => b.times - a.times).map((p) => ({ name: p.page, n: p.times }))} none="No page opened yet." />
        <Bars id="buttons" title="What they do" unit={times} note="How many times each button was used." all={use.actions.toSorted((a, b) => b.times - a.times).map((a) => ({ name: a.action, n: a.times }))} none="No button used yet." />
        <Bars id="searches" title="What they search" unit={people} note="People on the best day. Words we don't know are never saved." all={use.searches.map((s) => ({ name: s.search === "other" ? "Something else" : s.search.startsWith("skill: ") ? skillLabel(s.search.slice(7)) : s.search.replace(/^\w+: /, ""), n: s.people }))} none={few} />
        <Bars id="opened" title="Companies they open" unit={people} note="People on the best day." all={use.companies_opened.map((c) => ({ name: c.name, n: c.people, href: `/companies/${c.id}` }))} none={few} />
        <Bars id="paths" title="Jobs they aim for" unit={students} note="Students who chose this path." all={wish(wants.career_path)} none="It shows when 3 students choose the same path." />
        <Bars id="cities" title="Cities they want" unit={students} note="Students who chose this city." all={wish(wants.cities)} none="It shows when 3 students choose the same city." />
      </div>
      <Bars id="features" title="Parts of the app they use" unit={students} note={`Students who did it at least once, since the start.${used.some((f) => typeof f.students === "string") ? ` Fewer than 3 students: ${used.filter((f) => typeof f.students === "string").map((f) => f.feature[0].toLowerCase() + f.feature.slice(1)).join(", ")}.` : ""}`} all={used.flatMap((f) => typeof f.students === "number" && f.students > 0 ? [{ name: f.feature, n: f.students }] : []).toSorted((a, b) => b.n - a.n)} none="It shows from 3 students." />
      <section className="market-card" aria-labelledby="said"><h2 id="said">What they tell us</h2>
        {said.items.length ? <><p>Newest first. You never see who wrote it.</p><ul className="use-said">{said.items.slice(0, FIRST).map(message)}</ul><Rest n={said.items.length - FIRST}><ul className="use-said">{said.items.slice(FIRST).map(message)}</ul></Rest></> : <p>No message yet. Students write from Send feedback in the menu.</p>}</section>
    </div>
  </>;
}
