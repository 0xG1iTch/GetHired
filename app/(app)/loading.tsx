"use client";
import { useEffect, useState } from "react";
import { Star } from "@/components/shell/star";

// The student's route through the app. Tapping a stop explains it, so a slow page still teaches something true.
const stops = [
  ["Connect", "You choose which GitHub repositories come in. 42 adds your finished projects."],
  ["Prove", "Your projects suggest skills. Only the ones you confirm count in your fit score."],
  ["Choose", "Your career path is 30 of the 100 points in a fit score, so pick it early."],
  ["Find", "When two offers fit you about the same, the one where 1337 students worked comes first."],
  ["Share", "Your story helps the next student. Readers never see your name."],
] as const;

/** Fast pages never show this: it fades in after a moment. The menu around it keeps working. */
export default function Loading() {
  const [at, setAt] = useState(0), [touched, setTouched] = useState(false), [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (touched) return;
    const t = setInterval(() => setAt((n) => (n + 1) % stops.length), 2600);
    return () => clearInterval(t);
  }, [touched]);
  return (
    <div className="waiting">
      <p role="status" className="waiting-title">Getting your page ready</p>
      <div className="waiting-line" style={{ "--at": at } as React.CSSProperties}>
        <Star className="waiting-star" />
        <ol>{stops.map(([name], i) => <li key={name}><button type="button" aria-pressed={i === at} onClick={() => { setAt(i); setTouched(true); }}>{name}</button></li>)}</ol>
      </div>
      <p className="waiting-tip">{stops[at][1]}</p>
      {slow && <p className="mt-6">This is taking longer than usual. <button type="button" className="min-h-11 text-primary underline" onClick={() => location.reload()}>Reload the page</button> or open another one from the menu.</p>}
    </div>
  );
}
