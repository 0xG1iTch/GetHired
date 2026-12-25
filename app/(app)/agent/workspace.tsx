"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { PageContext } from "@/components/chat/page-context";
import { FitNumber } from "@/components/opportunities/fit";
import { day } from "@/lib/day";
import { ProofList } from "@/components/opportunities/proof-list";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { AskAgent } from "@/components/paths/ask-agent";
import { RoleScore, shownText, stepText } from "@/components/paths/role-score";
import { CompanyNews } from "@/components/profile/company-news";
import { Tracker } from "@/components/profile/tracker";
import { placesText } from "@/lib/cities";
import { reasons, type Mission } from "@/lib/mission";
import { askAbout, rolesNamed } from "@/lib/roles";
import { skillLabel as skill } from "@/lib/skills";
import type { workspace } from "@/services/workspace";
import type { NewsLine } from "@/services/company-news";
import { Briefing } from "./briefing";
import { labels } from "@/lib/opportunity-advice";
import { Preparation } from "./preparation";
import { Note } from "@/components/shell/note";
import { MissionGuide, Contributions, type GuideProps } from "./mission";
import { RefreshBriefing } from "./refresh";
import { Offers, type Offer } from "./offers";
import { feedbackAction } from "./actions";

type Props = Pick<ReturnType<typeof workspace>, "moves"|"active"|"due"|"summaryStats"> & { checkedAt?:string; news: NewsLine[]; offers: Offer[]; guide: GuideProps; feedback: {id:string; reason:string; title?:string}[];
  path:string|null; goal?:string; sources:Record<string,string>; names:Record<string,string> };
type Mode = "brief"|"edit"|"compare"|"track"|"skills"|"skip"|"restore"|"investigate";

function Signal() {
  return <svg className="signal" viewBox="0 0 160 160" aria-hidden="true">
    {Array.from({length:12}, (_,i) => <path key={i} d={`M 4 `+ (156-i*9) +` H `+(50+i*9)+` V 4`}
      stroke="currentColor" fill="none" strokeWidth="4"/>)}
  </svg>;
}

export function Workspace({checkedAt,summaryStats,news,guide,moves,offers,feedback,active,due,path,goal,sources,names}:Props) {
  const company = (id:string) => names[id] ?? "This company";
  const { choice, standings } = guide;
  const prefs = choice.preferences;
  const [proposal, propose] = useState<Partial<Mission>>();
  const [mode, setMode] = useState<Mode>(choice.draft ? "edit" : "brief");
  const [tracking, setTracking] = useState("");
  const [panel, setPanel] = useState(false);
  const [selected, select] = useState("");
  const [busy, start] = useTransition();
  const [notice, tell] = useState("");
  useEffect(() => { // <AskAgent> inside My plan: the answer is in the chat
    const show = () => setPanel(false);
    window.addEventListener("open-agent", show);
    return () => window.removeEventListener("open-agent", show);
  }, []);
  const current = selected ? offers.find(o => o.match.job.id === selected) : offers[0];
  const asked = (current?.match.job.requiredSkills ?? []).map(name => ({ skill: name, projects: current!.shown.find(s => s.skill === name)?.projects ?? null })).sort((a, b) => Number(!a.projects) - Number(!b.projects));
  const ids = offers.map(o => o.match.job.id);
  const editing = mode === "edit" || !choice.approved;
  // One tap to what matters now. The setup comes first, because every suggestion depends on it.
  const [move] = moves;
  const next = editing ? { label: "Continue my setup", href: "#mission-setup", run: () => reveal("mission-setup") }
    : ["track", "skip"].includes(mode) ? undefined
    : mode === "investigate" && current ? { label: "Track this offer", href: "#decision", run: () => { setMode("track"); reveal(); } }
    : { label: move.kind === "investigate" && offers[0] ? `Check ${company(offers[0].match.job.companyId)}` : move.label, href: move.href, run: move.kind === "investigate" ? () => open("investigate")
      : move.kind === "evidence" ? () => open("skills") : move.kind === "path" || move.kind === "search" ? () => open("edit")
      : move.kind === "follow-up" && move.jobId ? () => updateApplication(move.jobId!) : undefined };
  const reveal = (id = "decision") => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block: id === "mission-setup" ? "start" : "nearest"}));
  function open(next:Mode, index = 0, focus?:string) {
    const [direction] = rolesNamed(focus ?? "");
    propose(focus ? direction ? { pathId:direction.id } : { cities:[focus] } : undefined);
    setTracking("");
    select(ids[index] ?? "");
    setPanel(false);
    setMode(next);
    tell("");
    reveal(next === "edit" ? "mission-setup" : "decision");
  }
  function updateApplication(id:string) {
    open("track");
    setTracking(id);
    select(id);
  }
  function decide(id:string, reason:string) {
    start(async () => {
      const ok = await feedbackAction(id,reason).catch(() => false);
      if (ok) setMode("brief");
      tell(!ok ? "Couldn't update this role. Refresh and try again." : reason === "restore" ?
        "Restored to your search." : "Skipped. Your other preferences are unchanged.");
    });
  }
  const repeated = Object.entries(reasons).find(([key]) => key !== "other" && feedback.filter(f => f.reason === key).length >= 2);
  const focused = !editing && mode === "investigate" ? current?.match.job : undefined;
  return <div className="career-home agent-room">
    <PageContext selected={focused ? {kind:"job",id:focused.id} : null} label={focused?.title} visibleJobIds={editing ? [] : ids}/>
    <header className="career-index">
      <h1 className="micro">Career agent</h1>
      {choice.approved && <div className="view-switch" role="group" aria-label="Show">
        <button aria-pressed={!panel} onClick={() => setPanel(false)}>Chat</button>
        <button aria-pressed={panel} aria-controls="mission-panel" onClick={() => setPanel(true)}>My plan</button></div>}
      <div className="controls">
        {!editing && <button aria-label="Edit my search" onClick={() => open("edit")}><SlidersHorizontal size={16} aria-hidden="true"/><span>Edit my search</span></button>}<RefreshBriefing/></div>
    </header>

      <div className="career-grid" data-panel={panel} data-setup={!choice.approved || undefined}>
        {/* The chat never leaves the screen: the setup and the plan open around it, and a question brings the answer back into view (UX-110). */}
        <section className="career-dialog" aria-label="Career conversation" onSubmit={() => setPanel(false)}>
          <ChatPanel inline onGuide={open} next={next} focusedId={mode === "investigate" ? current?.match.job.id : undefined}
            welcome={editing ? undefined : <Briefing {...{offers, company, guide, moves, summaryStats, open, updateApplication}}/>}
            pinned={editing && <div aria-live="off">{choice.approved ? <button className="setup-back" onClick={() => open("brief")}><ArrowLeft size={16} aria-hidden="true"/>Back to my offers</button>
              : <p className="guide-hello"><b>Hi, I’m your career agent.</b> A few answers here and I find offers that fit you. You can also ask me anything below, at any time.</p>}<MissionGuide key={JSON.stringify(proposal)} {...guide} proposal={proposal} onClose={() => setMode("brief")}/></div>}
          >
            <div id="decision">
              {notice && <p role="status">{notice}</p>}
              {repeated && mode === "brief" && <p className="proposal">You’ve skipped multiple roles for “{repeated[1]}”. <button className="underline" onClick={() => open("edit")}>Review your mission</button></p>}
              {(!editing || mode === "skills") && mode !== "brief" && <div className="decision">
                <button className="float-right underline" onClick={() => open("brief")}>Close</button>
                {selected && !current && ["skip","investigate"].includes(mode) && <p role="status">{active.some(a => a.jobId === selected) ? <><b>Saved.</b> This offer is now in <Link href="/applications">your applications</Link>.</> : <>This offer is no longer in your list. <Link href="/opportunities">See all offers</Link></>}</p>}
                {mode === "skills" && <Contributions {...guide}/>}
                {mode === "restore" && <><h2>Skipped roles</h2>{feedback.map((f,i) => <p className="my-3" key={f.id}>
                  {i+1}. {f.title ?? "Listing unavailable"} · {reasons[f.reason as keyof typeof reasons] ?? "Skipped"} · <button disabled={busy} className="underline" onClick={() => decide(f.id,"restore")}>Restore</button></p>)}</>}
                {mode === "compare" && <><h2>Compare your first two</h2>
                  <div className="comparison">{offers.slice(0,2).map(({match, advice}) => <article key={match.job.id}>
                    <span className="micro">{match.job.isFictional && "Demo"}</span><FitNumber match={match}/>
                    <h3>{company(match.job.companyId)}</h3><Link href={`/opportunities/${encodeURIComponent(match.job.id)}?back=/agent`}>{match.job.title} ↗</Link>
                    <p><strong>{labels[advice.kind]}</strong> · {advice.reason}</p>
                    <p>{match.job.city ?? match.job.country ?? "Location unspecified"}</p>
                    <p>Confirmed · {match.met.map(m => skill(m.skill)).join(", ") || "None yet"}</p>
                    <p>Gaps · {match.missing.map(skill).join(", ") || "None listed"}</p><PlacementLine match={match}/>
                    <small>{sources[match.job.sourceId]} · {match.job.lastCheckedAt.slice(0,10)}</small>
                  </article>)}</div></>}
                {current && ["track","skip","investigate"].includes(mode) && <>
                  <span className="micro">{current.match.job.isFictional && "Demo · "}{company(current.match.job.companyId)}</span>
                  <h2>{current.match.job.title}</h2>
                  {mode === "investigate" && <>
                    <Preparation key={current.match.job.id} offer={current}/><FitNumber match={current.match}/>
                    {asked.length > 0 ? <><h3 className="mt-5 font-semibold">Employer asks for {asked.length} {asked.length === 1 ? "skill" : "skills"}, you show {asked.filter(a => a.projects).length}</h3>
                      <p className="text-sm text-muted-foreground">The score also counts your path, your projects and your preferences.</p>
                      <ProofList items={asked}/></> : <p>The listing names no required skill. Read the original offer.</p>}
                    <PlacementLine match={current.match}/>
                    <small>{sources[current.match.job.sourceId]} · Checked {day(current.match.job.lastCheckedAt)}</small>
                    <div className="controls"><Link className="solid" href={`/opportunities/${encodeURIComponent(current.match.job.id)}?back=/agent`}>Open full role ↗</Link>
                      <button onClick={() => { setMode("track"); reveal(); }}>Track this offer</button><button onClick={() => { setMode("skip"); reveal(); }}>Skip</button></div>
                  </>}
                  {mode === "skip" && <><p>Why skip this role? This only changes your shortlist.</p>
                    <div className="controls">{Object.entries(reasons).map(([key,label]) =>
                      <button key={key} disabled={busy} onClick={() => decide(current.match.job.id,key)}>{label}</button>)}</div>
                    <button className="underline" onClick={() => open("edit")}>Review my mission instead</button></>}
                </>}
                {/* Outside the offer: a tracked offer leaves the list, and its tracker still says what happened (UX-88). */}
                {mode === "track" && !!tracking && <h2>{active.find(a => a.jobId === tracking)?.role?.title ?? "Application update"}</h2>}
                {mode === "track" && (selected || current) && <Tracker entry={tracking ? active.find(a => a.jobId === tracking) : undefined} key={selected || current!.match.job.id} jobId={selected || current!.match.job.id}/>}
              </div>}
            </div>
          </ChatPanel>
        </section>
        {choice.approved && <aside id="mission-panel" aria-label="My plan" className="career-side">
          <Signal/>
          <span className="micro">I’m looking for</span>
          <h2>{path}</h2>
          <p>{prefs.engagement === "internship" ? "Internship" : "Job"} · {placesText(prefs.cities)}</p>
          {prefs.remoteOk && <p>Open to remote work</p>}
          {prefs.startFrom && <p>From {prefs.startFrom}</p>}
          <nav className="plan-links" aria-label="My plan">
            {choice.pathId && <Link href={`/roadmap/${choice.pathId}`}>Week by week plan ↗</Link>}
            <Link href="/roadmap#map">Map of all roles ↗</Link>
          </nav>
          {active.length > 0 && <Link href="/applications">My applications: {active.length} active, {due.length} due ↗</Link>}
          {goal && <Link href="/roadmap#next">Practise {goal} ↗</Link>}
          <details className="career-list" open={panel}>
            <summary>My shortlist ({ids.length})</summary>
            <header><h2>Offers to look at</h2><Link href="/opportunities">All live offers ↗</Link></header>
            {!ids.length && <Note title="No new suggestions" href="/opportunities" action="See all live offers">New offers appear here when they fit your mission. You can also change your mission or restore a role you skipped.</Note>}
            <Offers {...{offers, company, sources, open}}/>
            <small>Fit measures alignment with the role. It does not predict hiring.</small>
          </details>
          <button onClick={() => open("skills")}>Review skills ↗</button>
          {!!feedback.length && <button onClick={() => open("restore")}>Skipped ({feedback.length}) ↗</button>}
          {active.length > 0 && <details className="career-list">
            <summary>Update applications ({active.length})</summary>
            {active.map(a => <button key={a.jobId} onClick={() => updateApplication(a.jobId)} className="text-left">
              {a.role?.isFictional && "Demo · "}{a.role?.title ?? "Listing unavailable"} · {a.stage}{a.followUp && " · " + a.followUp}</button>)}
          </details>}
          <CompanyNews news={news}/>
          {summaryStats.monitoring.length > 0 && <section className="career-list"><h2>Monitoring</h2>
            <p>No other priority role here yet. Tracking these applications keeps you updated on openings and student stories.</p>
            {summaryStats.monitoring.map(c => <div key={c.id}><Link href={"/companies/"+encodeURIComponent(c.id)}>{c.demo && "Demo · "}{c.name} ↗</Link></div>)}
          </section>}
          {checkedAt && !summaryStats.demo && <small className="mt-4 block">Last employer board check · {day(checkedAt)} · {new Date(checkedAt).toISOString().slice(11,16)} UTC</small>}
          <Link href="/opportunities?scope=42">Check 42 Intra separately ↗</Link>
          <details className="career-list">
            <summary>Explore career directions</summary>
            <header><h2>Roles you could aim for</h2><Link href="/roadmap">All {standings.length} roles on the map ↗</Link></header>
            <ul className="role-list">{standings.slice(0,5).map(role => <li key={role.id}><div className="min-w-0">
              <h3><Link href={`/roadmap/${role.id}`}>{role.title}</Link></h3><p>{role.about}</p>
              <p className="why"><b>You show</b> {role.shown.length ? shownText(role.shown,3) : "nothing confirmed for it yet"}</p>
              {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
              <AskAgent className="min-h-11 text-sm underline underline-offset-4" question={askAbout(role.title)}>Ask me about it</AskAgent>
            </div><RoleScore score={role.score}/></li>)}</ul>
          </details>
        </aside>}
      </div>
  </div>;
}
