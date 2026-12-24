"use client";
import { useState } from "react";
import { AlignLeft, Check, CircleUserRound, FolderGit2, LayoutList, PenLine, Plus, Target, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/ui/score-ring";
import { type BetterLine, type CvCheck, type CvPart, cvParts, type Fix } from "@/lib/cv-check";

const icons: Record<CvPart, typeof Target> = { contact: CircleUserRound, summary: AlignLeft, structure: LayoutList, projects: FolderGit2, skills: Wrench, writing: PenLine, match: Target };
const cut = (text: string) => text.length > 110 ? `${text.slice(0, 110)}…` : text;
const FixRow = ({ fix }: { fix: Fix }) => <li><span className="cv-points">+{Math.max(1, Math.round(fix.points))}</span><div><p>{fix.text}</p>{fix.example && <small>Start here: “{cut(fix.example)}”</small>}</div></li>;
const ticks = [["date", "Date"], ["tools", "Tools"], ["result", "Result"], ["link", "Link"]] as const;

/** The score, the three things that add the most, then each section of the CV with what is good and what to fix. */
export function CvReview({ check, name }: { check: CvCheck; name: string }) {
  const first = check.fixes.slice(0, 3);
  return <>
    <section className="cv-card"><div className="cv-score"><ScoreRing value={check.score} size="lg" label="CV score" />
      <div><h2>{first.length ? "Start with these" : "Nothing left to fix here"}</h2><p>Your CV for {name}. The green number is what each fix adds.</p></div></div>
      {first.length > 0 && <ol className="cv-fixes">{first.map((fix) => <FixRow key={fix.id} fix={fix} />)}</ol>}
      <details><summary>How the score works</summary><p className="mt-2">Fixed rules, so the same CV always gets the same score. They follow what Rezi, Enhancv, Jobscan, Resume Worded and Harvard&apos;s career office look for. Each company uses its own tool, so this is not the score a company sees, and it is not your chance of being hired.</p></details></section>
    <section className="cv-card" aria-labelledby="cv-parts"><h2 id="cv-parts">Section by section</h2>
      <ul className="cv-parts">{check.parts.map(({ part, level, good, fixes }) => { const Icon = icons[part]; return <li key={part}><details>
        <summary><Icon size={19} aria-hidden="true" /><b>{cvParts[part]}</b><i aria-hidden="true"><i style={{ width: `${level * 100}%` }} /></i><span data-good={fixes.length ? undefined : ""}>{fixes.length ? `${fixes.length} to fix` : "Good"}</span></summary>
        {part === "projects" && check.entries.length > 0 && <ul className="cv-entries">{check.entries.map((entry, i) => <li key={i}><b>{cut(entry.title)}</b><span>{ticks.map(([id, label]) => <small key={id} data-on={entry[id] || undefined}>{entry[id] ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}{label}<span className="sr-only">{entry[id] ? " is there" : " is missing"}</span></small>)}</span></li>)}</ul>}
        {fixes.length > 0 && <ul className="cv-fixes">{fixes.map((fix) => <FixRow key={fix.id} fix={fix} />)}</ul>}
        {good.length > 0 && <ul className="cv-good">{good.map((text) => <li key={text}><Check size={16} aria-hidden="true" />{text}</li>)}</ul>}
      </details></li>; })}</ul></section>
  </>;
}

/** We read a sentence that the file cuts over two rows as one line. */
const inBody = (line: string) => new RegExp(line.split(" ").map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));
const blank = /(\[[^\]]+\])/;
/** The student's line, a better one, and a box to finish it. Blanks stay marked until the student fills them. */
function LineCard({ item, use, busy }: { item: BetterLine; use: ((text: string) => void) | null; busy: boolean }) {
  const [text, setText] = useState<string | null>(null), open = text !== null && blank.test(text);
  return <li className="cv-card"><small className="cv-where">{item.where}</small>
    <dl><dt>Now</dt><dd>{item.line}</dd><dt>Better</dt><dd className="cv-better">{item.better.split(blank).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)}</dd></dl>
    <p>{item.why}</p>
    {use && (text === null ? <Button type="button" variant="outline" className="h-11 w-fit px-5" onClick={() => setText(item.better)}>Write it in my CV</Button>
      : <><label>Your new line<textarea rows={3} autoFocus value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="flex flex-wrap items-center gap-4"><Button type="button" className="h-11 px-5" disabled={busy || open || !text.trim()} onClick={() => use(text.trim())}>{busy ? "Saving…" : "Save this line"}</Button><button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setText(null)}>Cancel</button>
          {open && <p>Replace the [brackets] with what is true, or delete them.</p>}</div></>)}
  </li>;
}
export function BetterLines({ lines, body, save, busy }: { lines: BetterLine[]; body: string; save: (body: string) => void; busy: boolean }) {
  if (!lines.length) return <p>Every line we could read starts with what you did and proves it.</p>;
  const card = (item: BetterLine) => <LineCard key={item.where + item.line} item={item} busy={busy} use={inBody(item.line).test(body) ? (text) => save(body.replace(inBody(item.line), () => text)) : null} />;
  return <><p>We keep your words and never add a fact. What only you know is in [brackets].</p>
    <ul className="cv-lines">{lines.slice(0, 3).map(card)}</ul>
    {lines.length > 3 && <details><summary>{lines.length - 3} more {lines.length === 4 ? "line" : "lines"}</summary><ul className="cv-lines mt-3">{lines.slice(3).map(card)}</ul></details>}</>;
}
