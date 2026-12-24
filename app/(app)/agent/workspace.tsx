"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowUpRight, ArrowRight, ArrowDownRight, SlidersHorizontal } from "lucide-react";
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
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { Note } from "@/components/shell/note";
import { MissionGuide, Contributions, type GuideProps } from "./mission";
import { RefreshBriefing } from "./refresh";
import { Offers, type Offer } from "./offers";
import { feedbackAction } from "./actions";

type Props = Pick<ReturnType<typeof workspace>, "moves"|"active"|"due"> & { news: NewsLine[]; offers: Offer[]; guide: GuideProps; feedback: {id:string; reason:string; title?:string}[];
  path:string|null; goal?:string; sources:Record<string,string>; names:Record<string,string> };
type Mode = "brief"|"edit"|"compare"|"track"|"skills"|"skip"|"restore"|"investigate";

function Signal() {
  return <svg className="signal" viewBox="0 0 160 160" aria-hidden="true">
    {Array.from({length:12}, (_,i) => <path key={i} d={`M 4 `+ (156-i*9) +` H `+(50+i*9)+` V 4`}
      stroke="currentColor" fill="none" strokeWidth="4"/>)}
  </svg>;
}

export function Workspace({news,guide,moves,offers,feedback,active,due,path,goal,sources,names}:Props) {
  const [action, ...others] = moves;
  const company = (id:string) => names[id] ?? "This company";
  const { choice, standings } = guide;
  const prefs = choice.preferences;
  const [proposal, propose] = useState<Partial<Mission>>();
  const [mode, setMode] = useState<Mode>(choice.draft ? "edit" : "brief");
  const [panel, setPanel] = useState(false);
  const [selected, select] = useState("");
  const [busy, start] = useTransition();
  const [notice, tell] = useState("");
  const current = selected ? offers.find(o => o.match.job.id === selected) : offers[0];
  const asked = (current?.match.job.requiredSkills ?? []).map(name => ({ skill: name, projects: current!.shown.find(s => s.skill === name)?.projects ?? null })).sort((a, b) => Number(!a.projects) - Number(!b.projects));
  const ids = offers.map(o => o.match.job.id);
  const editing = mode === "edit" || !choice.approved;
  const reveal = (id = "decision") => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block:"nearest"}));
  function open(next:Mode, index = 0, focus?:string) {
    const [direction] = rolesNamed(focus ?? "");
    propose(focus ? direction ? { pathId:direction.id } : { cities:[focus] } : undefined);
    select(ids[index] ?? "");
    setPanel(false);
    setMode(next);
    tell("");
    reveal(next === "edit" ? "mission-setup" : "decision");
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
  const first = offers[0]?.match;
  const lead = action.kind === "investigate" && first;
  const proof = lead && offers[0].shown.find(s => s.projects?.length);
  const project = proof && proof.projects?.[0];
  const top = lead ? offers.flatMap((offer, i) => offer.match.insufficientDetail || !offer.shown.length || offer.match.parts.path === 0 ? [] : [{ ...offer, i }]).slice(0, 4) : []; // one application is rarely enough
  return <div className={editing ? "career-home" : "career-home agent-room"}>
    <PageContext selected={null} visibleJobIds={editing ? [] : ids}/>
    <header className="career-index">
      <span className="micro">GetHired / Career agent</span>
      <div className="controls">
        {!editing && <button className="panel-switch" aria-expanded={panel} aria-controls="mission-panel" onClick={()=>setPanel(!panel)}>{panel ? "Back to chat" : "Mission & roles"}</button>}
        {!editing && <button onClick={() => open("edit")}><SlidersHorizontal size={15}/>Edit mission</button>}<RefreshBriefing/></div>
    </header>
    {!editing && <CompanyNews news={news}/>}
    {editing ? <MissionGuide {...guide} proposal={proposal} onClose={() => setMode("brief")}/> : <>
      <div className="career-grid" data-panel={panel}>
        <section className="career-dialog" aria-label="Career conversation">
          <ChatPanel inline onGuide={open} focusedId={mode === "investigate" ? current?.match.job.id : undefined}
            welcome={
              <section className="career-lead">
                <div className="micro eyebrow"><ArrowDownRight size={18}/> Your next move {lead && first.job.isFictional && " / Fictional listing"}</div>
                {top.length > 1 ? <>
                  <h1>Apply to these <em>{top.length} first.</em></h1>
                  <p>The closest offers to the skills you confirmed. Track each one, so nothing is forgotten.</p>
                  <ol className="lead-offers">{top.map(({ match, shown, i }) => <li key={match.job.id} className="boxed">
                    <CompanyLogo name={company(match.job.companyId)} logo={logoOf(match.job.companyId)} />
                    <div className="min-w-0"><Link href={`/opportunities/${encodeURIComponent(match.job.id)}?back=/agent`}>{match.job.title}</Link>
                      <small>{match.job.isFictional && "Fictional · "}{company(match.job.companyId)}{match.job.city && ` · ${match.job.city}`}</small>
                      <small>You show {shownText(shown.map((s) => ({ skill: s.skill, projects: [] })), 3)}</small></div>
                    <FitNumber match={match} size="sm"/>
                    <span className="controls"><button onClick={() => open("investigate", i)}>See why</button><button onClick={() => open("track", i)}>Track</button></span></li>)}</ol></> : <>
                <h1>{lead ? <>Start with <em>{company(first.job.companyId)}.</em></> : action.title}</h1>
                <p>{lead ? <>{project ? <>You used {skill(proof.skill)} in <strong>{project}</strong>. </> : null}The <strong>{first.job.title}</strong> role is {first.insufficientDetail ? "not scored" : `a ${Math.round(first.fit)}% fit`}{first.missing.length ? <> and also asks for {skill(first.missing[0])}. Let’s find an example you can show.</> : ", and you show every skill it names."}</> : action.detail}</p></>}
                <div className="controls">
                  {top.length > 1 ? <Link className="solid" href="/opportunities">All {offers.length} offers <ArrowUpRight size={17}/></Link> : lead ? <button className="solid" onClick={() => open("investigate")}>See this role <ArrowUpRight size={17}/></button> :
                    <Link className="solid" href={action.href}>{action.label} <ArrowUpRight size={16}/></Link>}
                  {ids.length > 1 && <button onClick={() => open("compare")}>Compare roles <ArrowRight size={16}/></button>}
                </div>
                {others.length > 0 && <details className="other-moves"><summary>Or do something else ({others.length})</summary>
                  <ul>{others.map(move => <li key={move.kind}><Link href={move.href}>{move.title.replace(/\.$/, "")}</Link><p>{move.detail}</p></li>)}</ul></details>}
              </section>
            }
          >
            <div id="decision">
              {notice && <p role="status">{notice}</p>}
              {repeated && mode === "brief" && <p className="proposal">You’ve skipped multiple roles for “{repeated[1]}”. <button className="underline" onClick={() => open("edit")}>Review your mission</button></p>}
              {mode !== "brief" && <div className="decision">
                <button className="float-right underline" onClick={() => open("brief")}>Close</button>
                {selected && !current && ["skip","investigate"].includes(mode) && <p role="status">{active.some(a => a.jobId === selected) ? <><b>Saved.</b> This offer is now in <Link href="/applications">your applications</Link>.</> : <>This offer is no longer in your list. <Link href="/opportunities">See all offers</Link></>}</p>}
                {mode === "skills" && <Contributions {...guide}/>}
                {mode === "restore" && <><h2>Skipped roles</h2>{feedback.map((f,i) => <p className="my-3" key={f.id}>
                  {i+1}. {f.title ?? "Listing unavailable"} · {reasons[f.reason as keyof typeof reasons] ?? "Skipped"} · <button disabled={busy} className="underline" onClick={() => decide(f.id,"restore")}>Restore</button></p>)}</>}
                {mode === "compare" && <><h2>Compare your first two</h2>
                  <div className="comparison">{offers.slice(0,2).map(({match}) => <article key={match.job.id}>
                    <span className="micro">{match.job.isFictional && "Demo"}</span><FitNumber match={match}/>
                    <h3>{company(match.job.companyId)}</h3><Link href={`/opportunities/${encodeURIComponent(match.job.id)}?back=/agent`}>{match.job.title} ↗</Link>
                    <p>{match.job.city ?? "Morocco, city not given"}</p>
                    <p>Confirmed · {match.met.map(m => skill(m.skill)).join(", ") || "None yet"}</p>
                    <p>Gaps · {match.missing.map(skill).join(", ") || "None listed"}</p><PlacementLine match={match}/>
                    <small>{sources[match.job.sourceId]} · {match.job.lastCheckedAt.slice(0,10)}</small>
                  </article>)}</div></>}
                {current && ["track","skip","investigate"].includes(mode) && <>
                  <span className="micro">{current.match.job.isFictional && "Demo · "}{company(current.match.job.companyId)}</span>
                  <h2>{current.match.job.title}</h2>
                  {mode === "investigate" && <>
                    <FitNumber match={current.match}/>
                    {asked.length > 0 ? <><h3 className="mt-5 font-semibold">Employer asks for {asked.length} {asked.length === 1 ? "skill" : "skills"}, you show {asked.filter(a => a.projects).length}</h3>
                      <p className="text-sm text-muted-foreground">The score also counts your path, your projects and your preferences.</p>
                      <ProofList items={asked}/></> : <p>The listing names no required skill. Read the original offer.</p>}
                    <PlacementLine match={current.match}/>
                    <small>{sources[current.match.job.sourceId]} · Checked {day(current.match.job.lastCheckedAt)}</small>
                    <div className="controls"><Link className="solid" href={`/opportunities/${encodeURIComponent(current.match.job.id)}?back=/agent#practice`}>Prepare ↗</Link>
                      <button onClick={() => { setMode("track"); reveal(); }}>Track this offer</button><button onClick={() => { setMode("skip"); reveal(); }}>Skip</button></div>
                  </>}
                  {mode === "skip" && <><p>Why skip this role? This only changes your shortlist.</p>
                    <div className="controls">{Object.entries(reasons).map(([key,label]) =>
                      <button key={key} disabled={busy} onClick={() => decide(current.match.job.id,key)}>{label}</button>)}</div>
                    <button className="underline" onClick={() => open("edit")}>Review my mission instead</button></>}
                </>}
                {/* Outside the offer: a tracked offer leaves the list, and its tracker still says what happened (UX-88). */}
                {mode === "track" && (selected || current) && <Tracker key={selected || current!.match.job.id} jobId={selected || current!.match.job.id}/>}
              </div>}
            </div>
          </ChatPanel>
        </section>
        <aside id="mission-panel" aria-label="Mission and roles" className="career-side">
          <Signal/>
          <span className="micro">Current mission</span>
          <h2>{path}</h2>
          <p>{prefs.engagement === "internship" ? "Internship" : "Job"} · {placesText(prefs.cities)}</p>
          {prefs.remoteOk && <p>Open to remote work</p>}
          {prefs.startFrom && <p>From {prefs.startFrom}</p>}
          {active.length > 0 && <Link href="/applications">{active.length} active · {due.length} due ↗</Link>}
          {goal && <Link href="/roadmap#next">Practise {goal} ↗</Link>}
          <button onClick={() => open("skills")}>Review skills ↗</button>
          {!!feedback.length && <button onClick={() => open("restore")}>Skipped ({feedback.length}) ↗</button>}
          {due.map(a => <Link key={a.jobId} href={"/applications#entry-" + a.jobId}>{a.role?.isFictional && "Demo · "}{a.role?.title ?? "Listing unavailable"} · {a.followUp}</Link>)}
          <section className="career-list">
            <header><h2>Offers for you</h2><Link href="/opportunities">All live offers ↗</Link></header>
            {!ids.length && <Note title="You have seen every offer that fits" href="/opportunities" action="See all live offers">New offers appear here when they fit your mission. You can also change your mission or restore a role you skipped.</Note>}
            <Offers {...{offers, company, sources, open}}/>
            <small>Fit measures alignment with the role. It does not predict hiring.</small>
          </section>
          <section className="career-list">
            <header><h2>Roles you could aim for</h2><Link href="/roadmap">All {standings.length} roles on the map ↗</Link></header>
            <ul className="role-list">{standings.slice(0,5).map(role => <li key={role.id}><div className="min-w-0">
              <h3><Link href={`/roadmap/${role.id}`}>{role.title}</Link></h3><p>{role.about}</p>
              <p className="why"><b>You show</b> {role.shown.length ? shownText(role.shown,3) : "nothing confirmed for it yet"}</p>
              {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
              <AskAgent className="min-h-11 text-sm underline underline-offset-4" question={askAbout(role.title)}>Ask me about it</AskAgent>
            </div><RoleScore score={role.score}/></li>)}</ul>
          </section>
        </aside>
      </div>
    </>}
  </div>;
}
