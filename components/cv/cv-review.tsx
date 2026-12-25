"use client";
import { useState } from "react";
import { AlignLeft, Check, CircleUserRound, FolderGit2, LayoutList, PenLine, Plus, Target, Wrench } from "lucide-react";
import Link from "next/link";
import { ResearchItem } from "@/components/market/research";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/ui/score-ring";
import { type BetterLine, type CvCheck, type CvFile, type CvPart, cvParts, type Fix } from "@/lib/cv-check";
import { type Research, researchFor } from "@/lib/research";
import { skillLabel } from "@/lib/skills";

const icons: Record<CvPart, typeof Target> = { contact: CircleUserRound, summary: AlignLeft, structure: LayoutList, projects: FolderGit2, skills: Wrench, writing: PenLine, match: Target };
const cut = (text: string) => text.length > 110 ? `${text.slice(0, 110)}…` : text;
const FixRow = ({ fix }: { fix: Fix }) => <li><span className="cv-points">+{Math.max(1, Math.round(fix.points))}</span><div><p>{fix.text}</p>{fix.example && <small>Start here: “{cut(fix.example)}”</small>}</div></li>;
const ticks = [["date", "Date"], ["tools", "Tools"], ["result", "Result"], ["link", "Link"]] as const;

export type Demand = { of: number; asked: Record<string, number> };
/** The words this target asks for, the most wanted in Morocco first: said, proven but not said, and not proven. A company's software searches for them. */
function Software({ check, proven, file, name, demand }: { check: CvCheck; proven: ReadonlySet<string>; file: CvFile; name: string; demand: Demand }) {
  const asked = (skill: string) => demand.asked[skill] ?? 0, all = [...check.shown, ...check.missing].toSorted((one, two) => asked(two) - asked(one)), say = all.find((one) => check.missing.includes(one) && proven.has(one));
  if (!all.length) return null;
  const state = (skill: string) => check.shown.includes(skill) ? ["yes", "Your CV says it"] : proven.has(skill) ? ["prove", "You proved it, say it"] : ["no", "Not proven yet"];
  return <section className="cv-card" aria-labelledby="cv-ats"><h2 id="cv-ats">What hiring software finds</h2>
    <p>Your CV says {check.shown.length} of the {all.length} skills we check for {name}. {say && <>Add <b>{skillLabel(say)}</b> first: you proved it and your CV doesn&apos;t say it. </>}{file.columns === null ? "We only have its text, so we can't check the layout." : file.columns > 1 ? "It has columns, and many tools mix their lines. Use one column." : "It has one column of real text, so software can read it in order."}</p>
    <table className="cv-demand"><thead><tr><th scope="col">Skill</th><th scope="col">Your CV</th>{demand.of > 0 && <th scope="col">Offers in Morocco</th>}</tr></thead>
      <tbody>{all.map((skill) => { const [on, words] = state(skill); return <tr key={skill}><th scope="row">{skillLabel(skill)}</th><td data-on={on}>{words}</td>{demand.of > 0 && <td>{asked(skill)} of {demand.of}</td>}</tr>; })}</tbody></table>
    {demand.of > 0 && <p className="text-sm">Counted in the offers we read lately, for every kind of tech work.</p>}</section>;
}

/** The score, the three things that add the most, then each section of the CV with what is good and what to fix. */
export function CvReview({ check, name, proven, file, demand, research, skills }: { check: CvCheck; name: string; proven: ReadonlySet<string>; file: CvFile; demand: Demand; research: Research[]; skills: string[] }) {
  const studies = researchFor(research, skills).slice(0, 2), said = new Set(check.shown);
  const first = check.fixes.filter((fix) => !fix.skill).slice(0, 3); // the skills have their own card
  return <>
    <section className="cv-card"><div className="cv-score"><ScoreRing value={check.score} size="lg" label="CV score" />
      <div><h2>{first.length ? "Start with these" : "Nothing left to fix here"}</h2><p>Your CV for {name}. The green number is what each fix adds.</p></div></div>
      {first.length > 0 && <ol className="cv-fixes">{first.map((fix) => <FixRow key={fix.id} fix={fix} />)}</ol>}
      <details><summary>How the score works</summary><p className="mt-2">Fixed rules, so the same CV always gets the same score. They follow what Rezi, Enhancv, Jobscan, Resume Worded and Harvard&apos;s career office look for. Each company uses its own tool, so this is not the score a company sees, and it is not your chance of being hired.</p></details></section>
    <Software check={check} proven={proven} file={file} name={name} demand={demand} />
    {studies.length > 0 && <section className="cv-card" aria-labelledby="cv-research"><h2 id="cv-research">What research in Morocco says</h2><p>Published studies that help you choose what to write. Green is what your CV says.</p>
      <div className="research-grid">{studies.map((item) => <ResearchItem key={item.id} item={item} shown={said} />)}</div><p><Link href="/market#research" className="underline underline-offset-4">See all the research</Link></p></section>}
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
