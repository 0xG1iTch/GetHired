"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { FileUp, Lock, Printer } from "lucide-react";
import { deleteCvAction, saveCvAction } from "@/app/(app)/cv/actions";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { ScoreRing } from "@/components/ui/score-ring";
import { cvLength, readCv, shownIn } from "@/lib/cv";
import { checkCv, type CvFile } from "@/lib/cv-check";
import { cvText, type Proof, tailorCv } from "@/lib/cv-tailor";
import { proofFor } from "@/lib/messages";
import { skillLabel } from "@/lib/skills";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { BetterLines, CvReview } from "./cv-review";
import { type CvTarget, targetName, TargetPicker } from "./cv-target";
import { MessageMaker } from "./message-maker";
import { CannotRead, readFile } from "./read-file";
import "./cv.css";

export type { CvTarget };
type Saved = { body: string; savedOn: string } & CvFile;
const views = [["score", "Score"], ["lines", "Better lines"], ["tailor", "Tailored CV"], ["messages", "Messages"], ["text", "My CV text"]] as const;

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

export function CvWorkspace({ cv, targets, first, proof, links, role, internship }: { cv: Saved | null; targets: CvTarget[]; first: string; proof: Proof[]; links: string[]; role: string | null; internship: boolean }) {
  const [view, setView] = useState<(typeof views)[number][0]>("score"), [targetId, setTargetId] = useState(first), [accepted, setAccepted] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null), [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition(), [copied, setCopied] = useState(false);
  const target = targets.find((one) => one.id === targetId) ?? targets[0], body = cv?.body ?? "";
  const confirmed = useMemo(() => { const all = new Map<string, string[]>(); for (const one of proof) for (const skill of one.skills) all.set(skill, [...(all.get(skill) ?? []), one.project]); return all; }, [proof]);
  const parsed = useMemo(() => readCv(body), [body]), file: CvFile = { source: cv?.source ?? "text", columns: cv?.columns ?? null };
  const goal = { role: target.role ?? role ?? target.label, company: target.company?.name ?? null, internship };
  const check = checkCv(body, file, target.skills, confirmed, goal.role), tailored = tailorCv(parsed, target.skills, proof, accepted, links, goal), after = checkCv(cvText(tailored), { ...file, columns: file.columns && 1 }, target.skills, confirmed, goal.role);
  const strongest = useMemo(() => { const shown = shownIn(body); return targets.filter((one) => one.group === "role" && one.skills.length).map((one) => ({ ...one, has: one.skills.filter((skill) => shown.has(skill)).length })).sort((a, b) => b.has / b.skills.length - a.has / a.skills.length).slice(0, 3); }, [targets, body]);
  if (!cv) return <AddCv />;
  const offers = targets.filter((one) => one.offer);
  const facts = (one: CvTarget) => ({ company: one.company!.name, internship, role, proof: proofFor(proof, one.skills), asks: one.skills.map(skillLabel), name: parsed.contact.name, phone: parsed.contact.phone, links: [...new Set([...parsed.contact.links, ...links])] });
  const pick = (id: string) => { setTargetId(id); setAccepted([]); }, save = (text: string) => start(async () => { const failed = await saveCvAction({ body: text, ...file }); setProblem(failed); if (!failed) setDraft(null); });
  return <div className="cv">
    <TargetPicker targets={targets} target={target} pick={pick} />
    <nav className="tabs" aria-label="My CV">{views.map(([id, label]) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>{label}</button>)}</nav>

    {view === "score" && <><CvReview check={check} name={targetName(target)} />
      <section className="cv-card"><h2>Your CV is strongest for</h2>
        <ul className="cv-picks">{strongest.map((one) => <li key={one.id}><button type="button" aria-pressed={one.id === target.id} onClick={() => pick(one.id)}><span><b>{one.label}</b><small>Shows {one.has} of its {one.skills.length} main skills</small></span></button></li>)}</ul></section></>}
    {view === "lines" && <BetterLines lines={check.lines} body={body} save={save} busy={busy} />}

    {view === "tailor" && <>
      <section className="cv-card"><div className="cv-score"><ScoreRing value={after.score} size="lg" label="Score after the changes" />
        <div><h2>Tailored for {targetName(target)}</h2><p>{after.score === check.score ? "Your own lines, with what proves this work first." : `Your own lines, with what proves this work first. From ${check.score}% to ${after.score}%.`}</p>
          </div></div>
        {tailored.moved.length > 0 && <ul className="cv-moved">{tailored.moved.map((line) => <li key={line}>{line}</li>)}</ul>}</section>
      {tailored.suggestions.length > 0 && <Choices legend="Make it stronger" hint="Tick only what is true for you.">{tailored.suggestions.map((one) => <Choice key={one.id} type="checkbox" name={one.id} title={one.text} hint={one.why} checked={accepted.includes(one.id)}
        onChange={() => setAccepted((now) => now.includes(one.id) ? now.filter((id) => id !== one.id) : [...now, one.id])} />)}</Choices>}
      <div className="flex flex-wrap gap-3"><Button type="button" className="h-11 px-5" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Print or save as PDF</Button>
        <Button type="button" variant="outline" className="h-11 px-5" onClick={() => navigator.clipboard.writeText(cvText(tailored)).then(() => setCopied(true), () => setProblem("Your browser blocked the copy."))}>{copied ? "Copied" : "Copy the text"}</Button></div>
      <article className="cv-sheet" aria-label="Tailored CV">{tailored.contact.map((line, i) => i ? <p key={i}>{line}</p> : <h2 key={i}>{line}</h2>)}
        {tailored.sections.map((section, i) => <section key={i}><h3>{section.title}</h3>{section.entries.map((entry, j) => <div key={j}>{entry.head.map((line, k) => k ? <p key={k}>{line}</p> : <h4 key={k}>{line}</h4>)}
          {entry.lines.length > 0 && <ul data-plain={section.kind === "projects" || section.kind === "experience" ? undefined : ""}>{entry.lines.map((line, k) => <li key={k}>{line}</li>)}</ul>}</div>)}</section>)}</article>
    </>}

    {view === "messages" && target.company && !target.offer && <section className="cv-card"><h2><CompanyLogo name={target.company.name} logo={logoOf(target.company.id)} size="sm" />Write to {target.company.name}</h2><MessageMaker key={target.id} facts={facts(target)} offers={[]} to="" /></section>}
    {view === "messages" && (offers.length ? <><p>One message per offer, with your closest projects already in it. Pick several: applying to more than one is normal. We never send anything.</p>
      <div className="cv-messages">{(target.offer ? [target, ...offers.filter((one) => one !== target)] : offers).slice(0, 10).map((one, i) => <details key={one.id} open={i === 0}><summary><CompanyLogo name={one.company!.name} logo={logoOf(one.company!.id)} size="sm" /><span>{targetName(one)}</span></summary><MessageMaker facts={facts(one)} offers={[one.offer!.title]} to={one.offer!.to} first="apply" /></details>)}</div>
      <p>No offer at a company you like? Open <Link href="/companies" className="underline underline-offset-4">its page</Link>: a message is ready there too.</p></>
      : <p>No live offer matches you right now. Open <Link href="/companies" className="underline underline-offset-4">a company</Link>: messages that need no offer are ready there.</p>)}

    {view === "text" && <section className="cv-card"><h2>What we read</h2><p>If a line is missing or in the wrong place here, a recruiter&apos;s tool can miss it too. Correct it here, and in your own file.</p>
      <label>Text of my CV<textarea rows={18} maxLength={cvLength} value={draft ?? body} onChange={(e) => setDraft(e.target.value)} /></label>
      <div className="flex flex-wrap items-center gap-4"><Button type="button" className="h-11 px-5" disabled={busy || draft === null || draft === body} onClick={() => draft !== null && save(draft)}>{busy ? "Saving…" : "Save the text"}</Button>
        <details><summary>Delete my CV</summary><button type="button" className="min-h-11 text-destructive underline underline-offset-4" onClick={() => start(async () => setProblem(await deleteCvAction()))}>Delete for good, you can&apos;t undo it</button></details></div>
      <hr /><h3>Use another file</h3><AddCv onSaved={() => { setDraft(null); setView("score"); }} /></section>}
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
  </div>;
}
