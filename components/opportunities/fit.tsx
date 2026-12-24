import { ListChecks, MapPin, Route, Wrench } from "lucide-react";
import { ScoreRing } from "@/components/ui/score-ring";
import type { Match } from "@/lib/contracts";
import { fitParts, provisional } from "@/lib/fit";

type Scored = Pick<Match, "fit" | "parts" | "insufficientDetail">;
const icons = { path: Route, skills: Wrench, evidence: ListChecks, preferences: MapPin };

/** The score as one circle. A listing with too little detail gets words, never a number. */
export function FitNumber({ match, size }: { match: Scored; size?: "sm" | "md" | "lg" }) {
  if (match.insufficientDetail) return <div className="fit"><span className="text-base">Not scored</span><small>Insufficient detail</small></div>;
  return <ScoreRing value={match.fit} size={size} label={provisional(match) ? "Provisional fit" : "Fit"} caption={provisional(match) ? "Provisional" : "Fit"} />;
}

/** Why a role has its score, part by part, in words (ARCH-42, UX-21). Shown only when the student asks for it. */
export function FitBreakdown({ match }: { match: Scored }) {
  if (match.insufficientDetail) return <p>The listing names no required skills, so a number would mislead you. Read the original offer, then compare it with your skills.</p>;
  return <>
    <dl className="fit-parts">{fitParts(match).map((p) => { const Icon = icons[p.key]; return (
      <div key={p.key} data-unset={p.level === null || undefined}>
        <dt><Icon size={16} aria-hidden="true" />{p.label}</dt><dd>{p.text}</dd>
        {p.level !== null && <i aria-hidden="true"><b style={{ width: `${p.level * 100}%` }} /></i>}
      </div>); })}</dl>
    <p className="text-sm text-muted-foreground">Exact score: {match.fit.toFixed(1)} out of 100. Your path and the required skills count most.</p>
  </>;
}
