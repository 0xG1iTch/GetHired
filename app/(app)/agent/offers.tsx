import Link from "next/link";
import { AskEmployer } from "@/components/opportunities/ask-employer";
import { FitMeter } from "@/components/opportunities/fit";
import { listed, shownText } from "@/components/paths/role-score";
import type { Match } from "@/lib/contracts";
import { education } from "@/lib/education";
import { fitText } from "@/lib/fit";
import type { Mission } from "@/lib/mission";
import { checks, strategyNote } from "@/services/strategy";
import { skillLabel } from "@/lib/skills";

export type Offer = { match: Match; shown: { skill: string; projects: string[] | null }[]; gain: { skill: string; fit: number } | null };
type Props = { offers: Offer[]; company: (id: string) => string; sources: Record<string, string>; enrollment?: Mission["enrollment"]; qualification?: Mission["qualification"]; open: (mode: "investigate" | "track" | "skip", index: number) => void };
const SHOWN = 5;

/** Every offer with its score, what proves it and what is missing, so the order explains itself (ARCH-42). */
export function Offers({ offers, company, sources, qualification, enrollment, open }: Props) {
  const row = ({ match, shown, gain }: Offer, i: number) => {
    const { job } = match;
    return <li key={job.id}>
      <span className="micro">{String(i + 1).padStart(2, "0")}</span>
      <div className="min-w-0">
        <span className="micro">{job.isFictional && "Fictional · "}{company(job.companyId)}{job.city && ` · ${job.city}`}</span>
        <h3><Link href={`/opportunities/${encodeURIComponent(job.id)}?back=/agent`}>{job.title}</Link></h3>
        <p>{fitText(match)}</p>
        {strategyNote(match) && <p>{strategyNote(match)}</p>}
        {match.assessment?.fieldExperience && <p>You’ve worked in this field before.</p>}
        {checks(match).length > 0 && <p>{checks(match).join(" · ")}</p>}
        <div className="max-w-sm py-1"><FitMeter match={match} /></div>
        <p>{shown.length ? <>You show {shownText(shown.map(s => ({ skill: s.skill, projects: s.projects ?? [] })), 3)}.</> : "None of the skills it names is confirmed in your profile."}</p>
        {match.missing.length > 0 && <p>Still missing: {listed(match.missing)}.{gain && ` Adding ${skillLabel(gain.skill)} brings your fit to ${gain.fit}.`}</p>}
        <p>{match.eligibility === "needs-confirmation" && job.educationText ? <>Check first: “{job.educationText}”</> : `${education(job.educationText, qualification, enrollment).reason}.`}</p>
        <small>{sources[job.sourceId]} · Checked {job.lastCheckedAt.slice(0, 10)}</small>
        <div className="controls">{(["investigate", "track", "skip"] as const).map(mode => <button key={mode} type="button" className="capitalize" onClick={() => open(mode, i)}>{mode}</button>)}</div>
        {match.eligibility === "needs-confirmation" && <AskEmployer title={job.title} />}
      </div>
    </li>;
  };
  return <>
    <ol>{offers.slice(0, SHOWN).map(row)}</ol>
    {offers.length > SHOWN && <details><summary className="w-fit cursor-pointer py-3">Show {offers.length - SHOWN} more</summary>
      <ol start={SHOWN + 1}>{offers.slice(SHOWN).map((offer, i) => row(offer, i + SHOWN))}</ol></details>}
  </>;
}
