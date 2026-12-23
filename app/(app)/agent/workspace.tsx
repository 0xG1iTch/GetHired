"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowUpRight, ArrowRight, ArrowDownRight, SlidersHorizontal } from "lucide-react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { PageContext } from "@/components/chat/page-context";
import { AskEmployer } from "@/components/opportunities/ask-employer";
import { FitMeter } from "@/components/opportunities/fit";
import { fitText } from "@/lib/fit";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { Tracker } from "@/components/profile/tracker";
import { education } from "@/lib/education";
import { reasons, type Mission } from "@/lib/mission";
import { skillLabel as skill } from "@/lib/skills";
import type { workspace } from "@/services/workspace";
import { Note } from "@/components/shell/note";
import { MissionGuide, Contributions, type GuideProps } from "./mission";
import { RefreshBriefing } from "./refresh";
import { feedbackAction } from "./actions";

type Props = ReturnType<typeof workspace> & { guide: GuideProps; feedback: {id:string; reason:string; title?:string}[];
  path:string|null; goal?:string; sources:Record<string,string>; names:Record<string,string> };
type Mode = "brief"|"edit"|"compare"|"track"|"skills"|"skip"|"restore"|"investigate";

function Signal() {
  return <svg className="signal" viewBox="0 0 160 160" aria-hidden="true">
    {Array.from({length:12}, (_,i) => <path key={i} d={`M 4 `+ (156-i*9) +` H `+(50+i*9)+` V 4`}
      stroke="currentColor" fill="none" strokeWidth="4"/>)}
  </svg>;
}

export function Workspace({guide,action,shortlist,questions,feedback,active,due,path,goal,sources,names}:Props) {
  const company = (id:string) => names[id] ?? "This company";
  const { choice, projects, rows } = guide;
  const prefs = choice.preferences;
  const [proposal, propose] = useState<Partial<Mission>>();
  const [mode, setMode] = useState<Mode>(choice.draft ? "edit" : "brief");
  const [selected, select] = useState("");
  const [busy, start] = useTransition();
  const [notice, tell] = useState("");
  const current = selected ? shortlist.find(s => s.role.jobId === selected) : shortlist[0];
  const ids = shortlist.map(s => s.role.jobId);
  const editing = mode === "edit" || !choice.approved;
  function open(next:Mode, index = 0, focus?:string) {
    const direction = guide.paths.find(p => [p.id, p.title.toLowerCase()].includes(focus?.toLowerCase() ?? ""));
    propose(focus ? direction ? { pathId:direction.id } : { cities:[focus] } : undefined);
    select(ids[index] ?? "");
    setMode(next);
    tell("");
    requestAnimationFrame(() => document.getElementById(next === "edit" ? "mission-setup" : "decision")?.scrollIntoView({block:"nearest"}));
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
  const first = shortlist[0]?.role;
  const lead = action.kind === "investigate" && first;
  const proof = lead && rows.find(row => row.status === "confirmed" && first.matched.includes(row.skill));
  const project = proof && projects.find(p => p.id === proof.projectId);
  return <div className="career-home">
    <PageContext selected={null} visibleJobIds={editing ? [] : ids}/>
    <header className="career-index">
      <span className="micro">GetHired / Career agent</span>
      <div className="controls">{!editing && <button onClick={() => open("edit")}><SlidersHorizontal size={15}/>Edit mission</button>}<RefreshBriefing/></div>
    </header>
    {editing ? <MissionGuide {...guide} proposal={proposal} onClose={() => setMode("brief")}/> : <>
      <div className="career-grid">
        <section className="career-lead">
          <div className="micro eyebrow"><ArrowDownRight size={18}/> Your next move {lead && first.isFictional && " / Fictional listing"}</div>
          <h1>{lead ? <>Start with <em>{company(first.companyId)}.</em></> : action.title}</h1>
          <p>{lead ? <>{project ? <>You used {skill(proof.skill)} in <strong>{project.name}</strong>.</> : first.reason + "."} The <strong>{first.title}</strong> role {first.missing.length ? <>also asks for {skill(first.missing[0])}. Let’s find an example you can show.</> : "matches your confirmed skills."}</> : action.detail}</p>
          <div className="controls">
            {lead ? <button className="solid" onClick={() => open("investigate")}>Investigate role <ArrowUpRight size={17}/></button> :
              <Link className="solid" href={action.href}>{action.label} <ArrowUpRight size={16}/></Link>}
            {ids.length > 1 && <button onClick={() => open("compare")}>Compare roles <ArrowRight size={16}/></button>}
          </div>
        </section>
        <aside className="career-side">
          <Signal/>
          <span className="micro">Current mission</span>
          <h2>{path}</h2>
          <p className="capitalize">{prefs.engagement} · {prefs.cities.join(", ") || "Any city"}</p>
          {prefs.remoteOk && <p>Open to remote work</p>}
          {prefs.startFrom && <p>From {prefs.startFrom}</p>}
          <Link href="/applications">{active.length} active · {due.length} due ↗</Link>
          <Link href="/plan">{goal ? "Practise " + goal : "Action plan"} ↗</Link>
          <button onClick={() => open("skills")}>Review skills ↗</button>
          {!!feedback.length && <button onClick={() => open("restore")}>Skipped ({feedback.length}) ↗</button>}
          {due.map(a => <Link key={a.jobId} href={"/applications#entry-" + a.jobId}>{a.role?.isFictional && "Demo · "}{a.role?.title ?? "Listing unavailable"} · {a.followUp}</Link>)}
        </aside>
        <section className="career-dialog" aria-label="Career conversation">
          <div id="decision">
            {notice && <p role="status">{notice}</p>}
            {repeated && mode === "brief" && <p className="proposal">You’ve skipped multiple roles for “{repeated[1]}”. <button className="underline" onClick={() => open("edit")}>Review your mission</button></p>}
            {mode !== "brief" && <div className="decision">
              <button className="float-right underline" onClick={() => open("brief")}>Close</button>
              {selected && !current && ["track","skip","investigate"].includes(mode) && <p role="status">This role has left your shortlist. <Link href="/applications">Check applications ↗</Link></p>}
              {mode === "skills" && <Contributions {...guide}/>}
              {mode === "restore" && <><h2>Skipped roles</h2>{feedback.map((f,i) => <p className="my-3" key={f.id}>
                {i+1}. {f.title ?? "Listing unavailable"} · {reasons[f.reason as keyof typeof reasons] ?? "Skipped"} · <button disabled={busy} className="underline" onClick={() => decide(f.id,"restore")}>Restore</button></p>)}</>}
              {mode === "compare" && <><h2>Compare your first two</h2>
                <div className="comparison">{shortlist.slice(0,2).map(({role,match}) => <article key={role.jobId}>
                  <span className="micro">{role.isFictional && "Demo · "}{fitText(match)}</span><FitMeter match={match}/>
                  <h3>{company(role.companyId)}</h3><Link href={role.href+"?back=/agent"}>{role.title} ↗</Link>
                  <p>{match.job.city} · {education(match.job.educationText,choice.qualification).reason}</p>
                  <p>Confirmed · {role.matched.map(skill).join(", ") || "None yet"}</p>
                  <p>Gaps · {role.missing.map(skill).join(", ") || "None listed"}</p><PlacementLine match={match}/>
                  <small>{sources[match.job.sourceId]} · {match.job.lastCheckedAt.slice(0,10)}</small>
                </article>)}</div></>}
              {current && ["track","skip","investigate"].includes(mode) && <>
                <span className="micro">{current.role.isFictional && "Demo · "}{company(current.role.companyId)}</span>
                <h2>{current.role.title}</h2>
                {mode === "investigate" && <>
                  <p>Employer asks · {current.match.job.requiredSkills.map(skill).join(", ") || "See listing"}</p>
                  <p>{education(current.match.job.educationText,choice.qualification).reason} {current.match.job.educationText}</p>
                  {rows.filter(r => r.status === "confirmed" && current.match.met.some(m => m.evidenceIds.includes(r.id))).map(r =>
                    <p key={r.id}><strong>{projects.find(p => p.id === r.projectId)?.name}</strong> · {r.claim}</p>)}
                  <PlacementLine match={current.match}/>
                  <small>{sources[current.match.job.sourceId]} · {current.match.job.lastCheckedAt.slice(0,10)}</small>
                  <div className="controls"><Link className="solid" href={current.role.href+"?back=/agent#practice"}>Prepare ↗</Link>
                    <button onClick={() => setMode("track")}>Track</button><button onClick={() => setMode("skip")}>Skip</button></div>
                </>}
                {mode === "track" && <Tracker key={current.role.jobId} jobId={current.role.jobId}/>}
                {mode === "skip" && <><p>Why skip this role? This only changes your shortlist.</p>
                  <div className="controls">{Object.entries(reasons).map(([key,label]) =>
                    <button key={key} disabled={busy} onClick={() => decide(current.role.jobId,key)}>{label}</button>)}</div>
                  <button className="underline" onClick={() => open("edit")}>Review my mission instead</button></>}
              </>}
            </div>}
          </div>
          <ChatPanel inline onGuide={open} focusedId={mode === "investigate" ? current?.role.jobId : undefined}/>
        </section>
      </div>
      <section className="career-list">
        <header><h2>Your shortlist</h2><Link href="/opportunities">All matches ↗</Link></header>
        {!ids.length && <Note title={questions.length ? "No role you can apply to without checking first" : "You have seen every role that fits"} href="/opportunities" action="See all live offers">{questions.length ? "The roles below fit your skills, but each one has a study condition to confirm with the employer." : "New offers appear here when they fit your mission. You can also change your mission or restore a role you skipped."}</Note>}
        <ol>{shortlist.map(({role,match},i) => <li key={role.jobId}>
          <span className="micro">0{i+1}</span><div>
            <span className="micro">{role.isFictional && "Fictional · "}{company(role.companyId)} · {match.job.city}</span>
            <h3><Link href={role.href+"?back=/agent"}>{role.title} ↗</Link></h3>
            <p>{education(match.job.educationText,choice.qualification).reason} · {role.matched.length ? "Confirmed · " + role.matched.map(skill).join(", ") : role.reason}</p>
            <small>{sources[match.job.sourceId]} · Checked {match.job.lastCheckedAt.slice(0,10)}</small>
            <div className="controls">{(["investigate","track","skip"] as const).map(m =>
              <button key={m} className="capitalize" onClick={() => open(m,i)}>{m}</button>)}</div>
          </div><span className="micro">{fitText(match)}</span>
        </li>)}</ol>
        <small>Fit measures alignment with the role. It does not predict hiring.</small>
      </section>
      {!!questions.length && <section className="career-list"><h2>Check with the employer</h2>
        {questions.map(({job}) => <article key={job.id} className="border-t py-4">
          <Link href={"/opportunities/"+encodeURIComponent(job.id)+"?back=/agent"}>{job.isFictional && "Fictional · "}{job.title} ↗</Link>
          <p>{company(job.companyId)}{job.city && " · " + job.city}</p>
          <p>{job.educationText} · {education(job.educationText,choice.qualification).reason}</p>
          <small>{sources[job.sourceId]} · {job.lastCheckedAt.slice(0,10)}</small>
          <AskEmployer title={job.title}/>
        </article>)}</section>}
    </>}
  </div>;
}
