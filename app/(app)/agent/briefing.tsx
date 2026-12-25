import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { StudyNote } from "@/components/opportunities/study-note";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { labels } from "@/lib/opportunity-advice";
import { skillLabel } from "@/lib/skills";
import { shownText } from "@/components/paths/role-score";
import type { Offer } from "./offers";
import type { workspace } from "@/services/workspace";
import type { GuideProps } from "./mission";

type Props = Pick<ReturnType<typeof workspace>, "moves"|"summaryStats"> & {
  offers: Offer[]; company: (id: string) => string; guide: GuideProps;
  updateApplication: (id:string) => void;
  open: (mode:"investigate"|"track"|"compare"|"skip"|"skills", index?:number) => void;
};

export function Briefing({ offers, company, guide, moves, summaryStats, open, updateApplication }: Props) {
  const [action, ...others] = moves;
  const { reviewed, counts, demo, rejected, next, goalMet } = summaryStats;
  const remaining = others.filter(m => m.kind !== "investigate" && m.kind !== "practice");
  const direction = guide.standings.find(item => item.id === guide.choice.pathId);
  const alternative = guide.standings.find(item => item.id !== direction?.id && item.shown.length);
  const lead = action.kind === "investigate";
  const focus = action.kind === "evidence" || action.kind === "path" ? [] : offers.filter(o => o.advice.kind !== "skip").slice(0, lead ? 3 : 1);
  const total = counts.apply + counts.investigate + counts.prepare;
  const first = focus[0];
  return <section className="career-lead">
    <div className="micro eyebrow"><ArrowDownRight size={18}/> Your next step {demo && " / Fictional listings"}</div>
    {!lead || !first ? <>
      <h2 className="lead-title">{!total && counts.skip && action.kind === "search" ? "Hold off for now." : action.title}</h2>
      <p>{action.detail}</p>
      <div className="controls">{action.kind === "follow-up" && action.jobId
        ? <button className="solid" onClick={() => updateApplication(action.jobId!)}>Update application</button>
        : <Link className="solid" href={action.href}>{action.label} <ArrowUpRight size={16}/></Link>}</div>
    </> : <>
      <h2 className="lead-title">{first.advice.kind === "prepare" ? "Prepare for " : "Start with "}
        <em>{company(first.match.job.companyId)}.</em></h2>
    </>}
    {rejected && !!focus.length && <p>These alternatives exclude roles where you recorded a rejection.</p>}
    <ol className="brief-options">{focus.map(({ match, advice, shown }, index) => {
      const { job } = match;
      const evidence = shown.find(item => item.projects?.length && match.met.some(m => m.skill === item.skill));
      return <li key={job.id} data-first={index === 0 || undefined}>
        <div className="brief-label micro" data-kind={advice.kind}>{labels[advice.kind]}</div>
        <div className="brief-position">
          <CompanyLogo name={company(job.companyId)} logo={logoOf(job.companyId)} />
          <div><h2><button onClick={() => open("investigate",index)}>{job.title}</button></h2>
            <small>{job.isFictional && "Fictional · "}{company(job.companyId)}{job.city && " · " + job.city}</small></div>
        </div>
        <p>{evidence && <>You used <strong>{skillLabel(evidence.skill)}</strong> {evidence.projects![0] !== "Learned elsewhere" && <> in {evidence.projects![0]}</>}. </>}{advice.reason}</p>
        <StudyNote compact text={job.educationText}/>
        {match.placement.visible && <PlacementLine match={match}/>}
        <div className="controls">
          <button className={index === 0 ? "solid" : ""} onClick={() => open("investigate",index)}>
            {advice.kind === "investigate" ? (job.educationText ? "Check requirements" : "Review details") : advice.kind === "prepare" ? "Plan practice" : "See why"}</button>
          <button onClick={() => open("track", index)}>Track</button>
          <button onClick={() => open("skip", index)}>Skip</button>
        </div>
      </li>;
    })}</ol>
    {focus.length > 1 && <button className="underline text-sm" onClick={() => open("compare")}>Compare the first two</button>}
    {direction && <details className="brief-method">
      <summary>Why {direction.title}?</summary>
      <p>{direction.day}</p>
      <p>{direction.shown.length ? <>Your evidence includes <strong>{shownText(direction.shown, 3)}</strong>.</> : "You chose this path. Confirm relevant project skills to check the fit."}</p>
      {direction.next[0] && <p>Next, show {skillLabel(direction.next[0].skill)} in {direction.next[0].again ? "another" : "a"} project.</p>}
      {alternative && <p>Also worth exploring · <Link className="underline" href={"/roadmap/" + alternative.id}>{alternative.title}</Link> uses {shownText(alternative.shown, 2)}.</p>}
    </details>}
    {!!reviewed && <div className="brief-tally" aria-label="Search summary">
      <span>{reviewed} {demo ? "demo" : "current"} {reviewed === 1 ? "role" : "roles"} checked</span>
      <span>{total} to consider</span>
      {!!counts.skip && <span>{counts.skip} low priority</span>}
      {!!counts.investigate && <span>{counts.investigate} to clarify</span>}
    </div>}
    {!!reviewed && <details className="brief-method">
      <summary>How I narrowed it down</summary>
      <p>I checked roles available for this search. Tracked and dismissed roles stay out of the shortlist. I set aside listings with too little detail and roles outside your path.</p>
      <p>{counts.apply} ready to apply · {counts.investigate} to investigate · {counts.prepare} to prepare for · {counts.skip} low priority.</p>
      <p>“Apply now” requires every listed skill, a fit of at least 60, and no known issue with the terms, experience or education. Fit is a comparison with your evidence. The employer decides eligibility.</p>
    </details>}
    {goalMet && <p role="status">Your confirmed evidence now covers your goal. <Link className="underline" href="/roadmap#next">Choose another skill</Link></p>}
    {next && action.kind !== "practice" && <details className="other-moves">
      <summary>Build evidence for {skillLabel(next.skill)}{next.jobIds.length ? " · requested in " + next.jobIds.length + (next.jobIds.length === 1 ? " role" : " roles") : ""}</summary>
      <p>{next.steps[0]}</p>
      <ul>{next.sources.map(s => <li key={s.jobId}><Link href={s.href}>{s.isFictional && "Demo · "}{s.title}</Link></li>)}</ul>
      <div className="controls"><Link href="/roadmap#next">Learning plan</Link><button onClick={() => open("skills")}>Review my evidence</button></div>
    </details>}
    {remaining.length > 0 && <details className="other-moves"><summary>Other next steps</summary>
      <ul>{remaining.map(move => <li key={move.kind}><Link href={move.href}>{move.title}</Link><p>{move.detail}</p></li>)}</ul></details>}
  </section>;
}
