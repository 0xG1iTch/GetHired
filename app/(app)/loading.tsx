"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { starPoints } from "@/components/shell/star";
import { findings } from "@/lib/survey";

// What each page is really doing while you wait. The first match wins, so the longer address comes first.
const pages: [string, string, string][] = [
  ["/opportunities/new", "Opening the offer form", "Paste a job description and most fields fill themselves in."],
  ["/opportunities/", "Opening this offer", "Comparing what it asks for with the skills you confirmed."],
  ["/opportunities", "Opening the offers", "Comparing each offer with the skills you confirmed."],
  ["/companies/", "Opening this company", "Collecting its facts, its offers and what students shared."],
  ["/companies", "Opening the companies", "Putting the ones that hire now first."],
  ["/stories", "Opening student stories", "Reading what other 1337 students shared."],
  ["/settings/career/", "Opening this role", "Measuring how close you are to it."],
  ["/settings/career", "Opening career paths", "Scoring every role from your confirmed skills."],
  ["/settings/projects", "Opening your projects", "Matching each project with the skills it shows."],
  ["/settings", "Opening settings", "Loading your account and preferences."],
  ["/agent", "Preparing your next move", "Reading your skills, offers and applications."],
  ["/applications", "Opening your applications", "Checking which follow-ups are due."],
  ["/plan", "Opening your action plan", "Picking the skills that would help you most."],
];
const tips = [
  ...findings.map(({ said: [some, all], text }) => `From our student form: ${some} of ${all} ${text}`),
  "Only skills you confirm count in your fit score.",
  "When two offers fit you about the same, the one where 1337 students worked comes first.",
];
const across = 9, down = 4;
const tiles = Array.from({ length: across * down }, (_, i) => ({ x: i % across, y: Math.floor(i / across) }));

/** A zellige wall. The wave starts from the tile you tap. Fast pages never show it: it fades in after a moment. */
export default function Loading() {
  const path = usePathname();
  const [wave, setWave] = useState({ from: 0, count: 0 }), [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const t = setTimeout(() => setWave((w) => ({ ...w, count: w.count + 1 })), 5000);
    return () => clearTimeout(t);
  }, [wave]);
  const [, title, doing] = pages.find(([address]) => path.startsWith(address)) ?? ["", "Getting your page ready", "The menu still works while you wait."];
  const start = tiles[wave.from];
  const next = (from: number) => setWave(({ count }) => ({ from, count: count + 1 }));
  return (
    <div className="waiting">
      <p role="status" className="waiting-title">{title}</p>
      <p className="mt-1 text-muted-foreground">{doing}</p>
      <svg key={wave.from} viewBox={`0 0 ${across * 100} ${down * 100}`} className="wall" aria-hidden="true">
        {tiles.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x * 100} ${y * 100})`} onClick={() => next(i)}>
            <polygon className="tile" points={starPoints} style={{ "--d": Math.hypot(x - start.x, y - start.y) } as React.CSSProperties} />
            <polygon className="touch" points={starPoints} />
          </g>
        ))}
      </svg>
      <p key={wave.count} className="waiting-tip">{tips[wave.count % tips.length]}</p>
      <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => next((wave.from * 7 + 13) % tiles.length)}>Tell me something else</button>
      {slow && <p className="mt-6">This is taking longer than usual. <button type="button" className="min-h-11 text-primary underline" onClick={() => location.reload()}>Reload the page</button> or open another one from the menu.</p>}
    </div>
  );
}
