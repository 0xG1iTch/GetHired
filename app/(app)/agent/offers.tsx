import { labels, type Advice } from "@/lib/opportunity-advice";
import Link from "next/link";
import { FitNumber } from "@/components/opportunities/fit";
import { listed, shownText } from "@/components/paths/role-score";
import { CompanyLogo } from "@/components/companies/logo";
import { DemoMark } from "@/components/ui/marks";
import { logoOf } from "@/lib/logos";
import type { Match } from "@/lib/contracts";
import { skillLabel } from "@/lib/skills";

export type Offer = { advice: Advice; match: Match; shown: { skill: string; projects: string[] | null }[]; gain: { skill: string; fit: number } | null };
type Props = { offers: Offer[]; company: (id: string) => string; sources: Record<string, string>; open: (mode: "investigate" | "track" | "skip", index: number) => void };
const SHOWN = 5;

/** Every offer with its score, what proves it and what is missing, so the order explains itself (ARCH-42). */
export function Offers({ offers, company, sources, open }: Props) {
  const same = new Set(offers.map(({ match }) => match.job.sourceId)).size === 1; // one source is named once, under the list
  const row = ({ match, shown, gain, advice }: Offer, i: number) => {
    const { job } = match;
    return <li key={job.id} className="boxed">
      <span className="micro">{String(i + 1).padStart(2, "0")}</span>
      <div className="min-w-0">
        <span className="micro offer-of"><CompanyLogo name={company(job.companyId)} logo={logoOf(job.companyId)} size="sm" />{job.isFictional && <DemoMark />}{company(job.companyId)}{job.city && ` · ${job.city}`}</span>
        <strong>{labels[advice.kind]}</strong><p>{advice.reason}</p>
        <h3><Link href={`/opportunities/${encodeURIComponent(job.id)}?back=/agent`}>{job.title}</Link></h3>
        <div className="py-1"><FitNumber match={match} size="sm" /></div>
        <p>{shown.length ? <>You show {shownText(shown.map(s => ({ skill: s.skill, projects: s.projects ?? [] })), 3)}.</> : "None of the skills it names is confirmed in your profile."}</p>
        {match.missing.length > 0 && <p>Still missing: {listed(match.missing)}.{gain && ` Adding ${skillLabel(gain.skill)} brings this one to ${Math.round(gain.fit)}%.`}</p>}
        {!same && <small>{sources[job.sourceId]}</small>}
        <div className="controls">{([["investigate", "See why"], ["track", "Track this offer"], ["skip", "Skip"]] as const).map(([mode, label]) => <button key={mode} type="button" onClick={() => open(mode, i)}>{label}</button>)}</div>
      </div>
    </li>;
  };
  return <>
    <ol>{offers.slice(0, SHOWN).map(row)}</ol>
    {offers.length > SHOWN && <details><summary className="w-fit cursor-pointer py-3">Show {offers.length - SHOWN} more</summary>
      <ol start={SHOWN + 1}>{offers.slice(SHOWN).map((offer, i) => row(offer, i + SHOWN))}</ol></details>}
    {same && <small>{sources[offers[0].match.job.sourceId]}. Each offer shows when we last checked it.</small>}
  </>;
}
