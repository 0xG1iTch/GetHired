import "./score-ring.css";

/** Every score in the app looks like this: one arc and its percentage. What it is made of stays behind "What makes this score". */
export function ScoreRing({ value, label, caption, size = "md" }: { value: number; label: string; caption?: string; size?: "sm" | "md" | "lg" }) {
  const shown = Math.round(value);
  return <span className="score-ring" data-size={size}>
    <span className="score-ring-face" role="img" aria-label={`${label}: ${shown}%`}>
      <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" />{shown > 0 && <circle cx="18" cy="18" r="16" pathLength="100" strokeDasharray={`${shown} 100`} />}</svg>
      <b>{shown}%</b>
    </span>
    {caption && <small>{caption}</small>}
  </span>;
}
