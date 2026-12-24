"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CircleCheck, FileUp, ListChecks, Lock, Printer, ScanText, Sparkles, Target as TargetIcon } from "lucide-react";
import { deleteCvAction, saveCvAction } from "@/app/(app)/cv/actions";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { ScoreRing } from "@/components/ui/score-ring";
import { cvLength, readCv, shownIn } from "@/lib/cv";
import { checkCv, type CvFile, type CvPart, cvParts, type Fix } from "@/lib/cv-check";
import { cvText, type Proof, tailorCv } from "@/lib/cv-tailor";
import { proofFor } from "@/lib/messages";
import { skillLabel } from "@/lib/skills";
import { MessageMaker } from "./message-maker";
import { CannotRead, readFile } from "./read-file";
import "./cv.css";

/** What the CV is compared with: a kind of work, or one live offer. */
export type CvTarget = { id: string; label: string; skills: string[]; offer: { title: string; company: string; companyId: string; to: string } | null };
type Saved = { body: string; savedOn: string } & CvFile;
const icons: Record<CvPart, typeof ScanText> = { readable: ScanText, complete: ListChecks, proof: CircleCheck, match: TargetIcon };
const views = [["score", "Score"], ["tailor", "Tailored CV"], ["messages", "Messages"], ["text", "My CV text"]] as const;

function AddCv({ onSaved }: { onSaved?: () => void }) {
  const [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition(), [text, setText] = useState("");
  const save = (cv: { body: string } & CvFile) => start(async () => { const failed = await saveCvAction({ ...cv, body: cv.body.slice(0, cvLength) }); setProblem(failed); if (!failed) onSaved?.(); });
  const pick = (file: File | undefined) => file && start(async () => {
    setProblem(null);
    try { save(await readFile(file)); } catch (e) { setProblem(e instanceof CannotRead ? e.message : "We couldn't open this file. Paste the text of your CV below."); }
  });
  return <section className="cv-add" aria-label="Add my CV">
    <label className="cv-drop" data-busy={busy || undefined}><FileUp size={26} aria-hidden="true" /><b>{busy ? "Reading your CV…" : "Choose my CV"}</b><span>PDF or Word (.docx)</span>
      <input type="file" className="sr-only" disabled={busy} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <p className="flex items-start gap-2 text-sm text-muted-foreground"><Lock size={15} className="mt-0.5 shrink-0" aria-hidden="true" />Your browser reads the file, so we never receive it. We keep only its text. Nobody else sees it, and it is never sent to the AI.</p>
    <details><summary>Or paste its text</summary><label className="mt-2 block">Text of my CV<textarea rows={8} maxLength={cvLength} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <Button type="button" variant="outline" className="mt-3 h-11 px-5" disabled={busy || text.trim().length < 40} onClick={() => save({ body: text, source: "text", columns: null })}>Use this text</Button></details>
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
  </section>;
}
const FixRow = ({ fix }: { fix: Fix }) => <li><span className="cv-points">+{Math.max(1, Math.round(fix.points))}</span><div><p>{fix.text}</p>{fix.example && <small>For example: “{fix.example.length > 110 ? `${fix.example.slice(0, 110)}…` : fix.example}”</small>}</div></li>;

export function CvWorkspace({ cv, targets, first, proof, links, role, internship }: { cv: Saved | null; targets: CvTarget[]; first: string; proof: Proof[]; links: string[]; role: string | null; internship: boolean }) {
  const [view, setView] = useState<(typeof views)[number][0]>("score"), [targetId, setTargetId] = useState(first), [accepted, setAccepted] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null), [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition(), [copied, setCopied] = useState(false);
  const target = targets.find((one) => one.id === targetId) ?? targets[0], body = cv?.body ?? "";
  const confirmed = useMemo(() => { const all = new Map<string, string[]>(); for (const one of proof) for (const skill of one.skills) all.set(skill, [...(all.get(skill) ?? []), one.project]); return all; }, [proof]);
  const parsed = useMemo(() => readCv(body), [body]), file: CvFile = { source: cv?.source ?? "text", columns: cv?.columns ?? null };
  const check = checkCv(body, file, target.skills, confirmed), tailored = tailorCv(parsed, target.skills, proof, accepted, links), after = checkCv(cvText(tailored), { ...file, columns: file.columns && 1 }, target.skills, confirmed);
  const strongest = useMemo(() => { const shown = shownIn(body); return targets.filter((one) => !one.offer && one.skills.length).map((one) => ({ ...one, has: one.skills.filter((skill) => shown.has(skill)).length })).sort((a, b) => b.has / b.skills.length - a.has / a.skills.length).slice(0, 3); }, [targets, body]);
  if (!cv) return <AddCv />;
  const roles = targets.filter((one) => !one.offer), offers = targets.filter((one) => one.offer);
  const facts = (one: CvTarget) => ({ company: one.offer!.company, internship, role, proof: proofFor(proof, one.skills), asks: one.skills.map(skillLabel), name: parsed.contact.name, phone: parsed.contact.phone, links: [...new Set([...parsed.contact.links, ...links])] });
  return <div className="cv">
    <label className="cv-target">Compare it with<select value={target.id} onChange={(e) => { setTargetId(e.target.value); setAccepted([]); }}>
      <optgroup label="A kind of work">{roles.map((one) => <option key={one.id} value={one.id}>{one.label}</option>)}</optgroup>
      {offers.length > 0 && <optgroup label="A live offer">{offers.map((one) => <option key={one.id} value={one.id}>{one.label}</option>)}</optgroup>}</select></label>
    <nav className="tabs" aria-label="My CV">{views.map(([id, label]) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>{label}</button>)}</nav>

    {view === "score" && <>
      <section className="cv-score"><ScoreRing value={check.score} size="lg" label="CV score" />
        <div><h2>{check.fixes.length ? `${check.fixes.length === 1 ? "One thing" : `${Math.min(check.fixes.length, 5)} things`} to improve first` : "Nothing left to fix here"}</h2>
          <p>Fixed rules, so the same CV always gets the same score. It says how clear your CV is for this work, not your chance of being hired. Each company uses its own tool.</p></div></section>
      <dl className="fit-parts">{check.parts.map(({ part, level }) => { const Icon = icons[part]; return <div key={part}><dt><Icon size={16} aria-hidden="true" />{cvParts[part]}</dt><dd>{Math.round(level * 100)}%</dd><i aria-hidden="true"><b style={{ width: `${level * 100}%` }} /></i></div>; })}</dl>
      {check.fixes.length > 0 && <section className="cv-card"><h2><ListChecks size={19} aria-hidden="true" />What to improve</h2><p>The number is what each fix adds to your score.</p>
        <ul className="cv-fixes">{check.fixes.slice(0, 5).map((fix) => <FixRow key={fix.id} fix={fix} />)}</ul>
        {check.fixes.length > 5 && <details className="more"><summary>{check.fixes.length - 5} more</summary><ul className="cv-fixes">{check.fixes.slice(5).map((fix) => <FixRow key={fix.id} fix={fix} />)}</ul></details>}</section>}
      <section className="cv-card"><h2><Sparkles size={19} aria-hidden="true" />Your CV is strongest for</h2>
        <ul className="cv-strong">{strongest.map((one) => <li key={one.id}><button type="button" aria-pressed={one.id === target.id} onClick={() => { setTargetId(one.id); setAccepted([]); }}><b>{one.label}</b><small>Shows {one.has} of its {one.skills.length} main skills</small></button></li>)}</ul></section>
    </>}

    {view === "tailor" && <>
      <section className="cv-score"><ScoreRing value={after.score} size="lg" label="Score after the changes" />
        <div><h2>{after.score === check.score ? `Already in the best order for ${target.label}` : `From ${check.score}% to ${after.score}% for ${target.label}`}</h2><p>Only your own lines, in one column, with what proves this work first. We never write a claim for you.</p>
          {tailored.moved.length > 0 && <ul className="cv-moved">{tailored.moved.map((line) => <li key={line}>{line}</li>)}</ul>}</div></section>
      {tailored.suggestions.length > 0 && <Choices legend="Add what you already confirmed" hint="Tick only what is true for you.">{tailored.suggestions.map((one) => <Choice key={one.id} type="checkbox" name={one.id} title={one.text} hint={one.why} checked={accepted.includes(one.id)}
        onChange={() => setAccepted((now) => now.includes(one.id) ? now.filter((id) => id !== one.id) : [...now, one.id])} />)}</Choices>}
      <div className="flex flex-wrap gap-3"><Button type="button" className="h-11 px-5" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Print or save as PDF</Button>
        <Button type="button" variant="outline" className="h-11 px-5" onClick={() => navigator.clipboard.writeText(cvText(tailored)).then(() => setCopied(true), () => setProblem("Your browser blocked the copy."))}>{copied ? "Copied" : "Copy the text"}</Button></div>
      <article className="cv-sheet" aria-label="Tailored CV">{tailored.contact.map((line, i) => i ? <p key={i}>{line}</p> : <h2 key={i}>{line}</h2>)}
        {tailored.sections.map((section, i) => <section key={i}><h3>{section.title}</h3>{section.entries.map((entry, j) => <div key={j}>{entry.head.map((line, k) => k ? <p key={k}>{line}</p> : <h4 key={k}>{line}</h4>)}
          {entry.lines.length > 0 && <ul data-plain={section.kind === "projects" || section.kind === "experience" ? undefined : ""}>{entry.lines.map((line, k) => <li key={k}>{line}</li>)}</ul>}</div>)}</section>)}</article>
    </>}

    {view === "messages" && (offers.length ? <><p>One message per offer, with your closest projects already in it. Pick several: applying to more than one is normal. We never send anything.</p>
      <div className="cv-messages">{(target.offer ? [target, ...offers.filter((one) => one !== target)] : offers).slice(0, 10).map((one, i) => <details key={one.id} open={i === 0}><summary>{one.label}</summary><MessageMaker facts={facts(one)} offers={[one.offer!.title]} to={one.offer!.to} first="apply" /></details>)}</div>
      <p>No offer at a company you like? Open <Link href="/companies" className="underline underline-offset-4">its page</Link>: a message is ready there too.</p></>
      : <p>No live offer matches you right now. Open <Link href="/companies" className="underline underline-offset-4">a company</Link>: messages that need no offer are ready there.</p>)}

    {view === "text" && <section className="cv-card"><h2><ScanText size={19} aria-hidden="true" />What we read</h2><p>If a line is missing or in the wrong place here, a recruiter&apos;s tool can miss it too. Correct it here, and in your own file.</p>
      <label>Text of my CV<textarea rows={18} maxLength={cvLength} value={draft ?? body} onChange={(e) => setDraft(e.target.value)} /></label>
      <div className="flex flex-wrap items-center gap-4"><Button type="button" className="h-11 px-5" disabled={busy || draft === null || draft === body} onClick={() => start(async () => { const failed = await saveCvAction({ body: draft, ...file }); setProblem(failed); if (!failed) setDraft(null); })}>{busy ? "Saving…" : "Save the text"}</Button>
        <details><summary>Delete my CV</summary><button type="button" className="min-h-11 text-destructive underline underline-offset-4" onClick={() => start(async () => setProblem(await deleteCvAction()))}>Delete for good, you can&apos;t undo it</button></details></div>
      <hr /><h3>Use another file</h3><AddCv onSaved={() => { setDraft(null); setView("score"); }} /></section>}
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
  </div>;
}
