import type { Match } from "@/lib/contracts";
import { fitParts, fitText, provisional, WEIGHTS } from "@/lib/fit";

type Scored = Pick<Match, "fit" | "parts" | "insufficientDetail">;

/** One bar in four parts, as wide as each part counts. Striped = it couldn't count. The words beside it say the same (UX-41). */
export function FitMeter({ match }: { match: Scored }) {
  if (match.insufficientDetail) return null;
  const parts = fitParts(match);
  return (
    <div className="meter" role="img" aria-label={`${fitText(match)}. ${parts.map((p) => `${p.label}: ${p.text}`).join(". ")}.`}>
      {parts.map((p) => <span key={p.key} style={{ flexGrow: WEIGHTS[p.key] }} data-unset={p.level === null || undefined}>
        {!!p.level && <i style={{ width: `${p.level * 100}%` }} />}</span>)}
    </div>
  );
}

export function FitNumber({ match }: { match: Scored }) {
  if (match.insufficientDetail) return <div className="fit"><span className="text-base">Not scored</span><small>Insufficient detail</small></div>;
  return <div className="fit">{match.fit % 1 ? match.fit.toFixed(1) : match.fit}<small>{provisional(match) ? "Provisional fit" : "Fit"} / 100</small></div>;
}

/** Why a role has its score, part by part, in words (ARCH-42, UX-21). */
export function FitBreakdown({ match }: { match: Scored }) {
  if (match.insufficientDetail) return <p>The listing names no required skills, so a number would mislead you. Read the original offer, then compare it with your skills.</p>;
  return (
    <div className="grid gap-4">
      <FitMeter match={match} />
      <dl className="fit-parts">{fitParts(match).map((p) => (
        <div key={p.key} data-unset={p.level === null || undefined}><dt>{p.label}</dt><dd>{p.text}</dd></div>))}</dl>
    </div>
  );
}
