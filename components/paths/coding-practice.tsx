"use client";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { patterns, problemUrl } from "@/lib/learn";
import { daysLeft, type Level, levels, many, noPractice, practiceOrder, type Practice, readPractice } from "@/lib/practice";
import type { Role } from "@/lib/roles";

const names: Record<Level, string> = { new: "New", shaky: "Shaky", solid: "Solid" };
const localDay = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd where the student is
const links = (one: (typeof patterns)[number]) => one.problems.map(([name, slug]) => <a key={slug} href={problemUrl(slug)} target="_blank" rel="noreferrer">{name} <ExternalLink size={14} aria-hidden="true" /></a>);

/** UX-104: the student says how well they know each pattern, and we say what comes next and why. It stays in this browser, and signing out clears it. */
export function CodingPractice({ userId, role }: { userId: string; role?: Pick<Role, "title" | "field"> }) {
  const place = `gethired-practice:${userId}`;
  const [{ kept, today }, setState] = useState<{ kept: Practice; today: string }>({ kept: noPractice, today: "" });
  useEffect(() => {
    const first = requestAnimationFrame(() => {
      let saved: Practice | null = null;
      try { saved = readPractice(localStorage.getItem(place)); } catch { /* blocked storage: start empty */ }
      setState({ kept: saved ?? noPractice, today: localDay() });
    });
    return () => cancelAnimationFrame(first);
  }, [place]);
  const keep = (next: Practice) => { setState({ kept: next, today: localDay() }); try { localStorage.setItem(place, JSON.stringify(next)); } catch { /* a full or blocked storage only loses the copy */ } };
  const mark = (id: string, level: Level) => keep({ ...kept, marks: { ...kept.marks, [id]: { level, on: localDay() } } });

  const steps = practiceOrder(kept, today, role), [next] = steps, left = daysLeft(kept.interview, today), late = steps.filter((step) => !step.fits);
  const title = next.state === "solid" ? "All eight are solid" : next.state === "waiting" ? "Nothing to review today" : `Practise next: ${next.pattern.title}`;
  const why = next.state === "solid" ? "Keep them fresh with a new problem from the sites below." : next.state === "waiting" ? `${next.pattern.title} comes first. ${next.why}` : next.why;
  return <>
    <section className="practice-next" aria-labelledby="practice-next">
      <div role="status"><h3 id="practice-next">{title}</h3><p>{why}</p>
        {left !== null && <p>{left === 0 ? "Your interview is today. Good luck!" : `${many(left, "day")} until your interview.`}{left > 0 && late.length > 0 && ` At one problem a day, ${many(late.length, "pattern")} may not fit. Start from the top.`}</p>}</div>
      {next.state !== "solid" && <p className="practice-links">{links(next.pattern)}</p>}
      {next.state === "ready" && kept.marks[next.pattern.id]?.level === "shaky" && <Button type="button" variant="outline" className="h-11 w-fit px-4" onClick={() => mark(next.pattern.id, "shaky")}>Reviewed, still shaky</Button>}
      <details><summary>See my full order</summary><ol>{steps.map((step) => <li key={step.pattern.id}><strong>{step.pattern.title}</strong><span>{step.why}{!step.fits && " It may not fit before your interview."}</span></li>)}</ol></details>
    </section>
    <label className="practice-date">Interview date <small>Optional. Shaky patterns come back sooner in the last week.</small>
      <input type="date" min={today || undefined} value={kept.interview} disabled={!today} onChange={(event) => keep({ ...kept, interview: event.target.value })} /></label>
    <h3 className="get-in-title">How well do you know each one?</h3>
    <p className="text-muted-foreground">Solid means you can solve it alone and explain it. Your answers stay in this browser and are cleared when you sign out.</p>
    <ul className="patterns">{patterns.map((one) => <li key={one.id}><strong>{one.title}</strong><span>{one.use}</span><p>{links(one)}</p>
      <fieldset className="practice-level" disabled={!today}><legend className="sr-only">How well you know {one.title}</legend>
        {levels.map((level) => <label key={level}><input type="radio" name={`level-${one.id}`} checked={(kept.marks[one.id]?.level ?? "new") === level} onChange={() => mark(one.id, level)} />{names[level]}</label>)}</fieldset></li>)}</ul>
  </>;
}
