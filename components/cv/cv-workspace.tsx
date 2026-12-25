"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, FileUp, Lock, Printer, Sparkles } from "lucide-react";
import { addCvAction, deleteCvAction, saveCvAction } from "@/app/(app)/cv/actions";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { ScoreRing } from "@/components/ui/score-ring";
import { cvLength, missingContact, readCv, shownIn, siteOf } from "@/lib/cv";
import { checkCv, type CvFile } from "@/lib/cv-check";
import { starterCv } from "@/lib/cv-start";
import { cvText, isFrench, type Proof, tailorCv } from "@/lib/cv-tailor";
import { proofFor } from "@/lib/messages";
import { skillLabel } from "@/lib/skills";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import type { Research } from "@/lib/research";
import { BetterLines, CvReview, type Demand } from "./cv-review";
import { ContactCard } from "./contact-card";
import { CvPage } from "./cv-sheet";
import { type CvTarget, targetName, TargetPicker } from "./cv-target";
import { ProjectWriter, type WriterProject } from "./project-writer";
import { MessageMaker } from "./message-maker";
import { CannotRead, readFile } from "./read-file";
import { CannotReadPicture } from "@/components/ocr/read-picture";
import { readScan } from "./read-scan";
import "./cv.css";

export type { CvTarget };
type Saved = { body: string; savedOn: string } & CvFile;
const steps = [["check", "Check"], ["fix", "Fix"], ["send", "Send"]] as const;
type View = (typeof steps)[number][0] | "text";

function AddCv({ onSaved }: { onSaved?: () => void }) {
  const [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition(), [text, setText] = useState(""), [step, setStep] = useState(""), [scan, setScan] = useState(false);
  const save = (cv: { body: string } & CvFile) => start(async () => { const failed = await addCvAction({ ...cv, body: cv.body.slice(0, cvLength) }); setProblem(failed); if (!failed) onSaved?.(); });
  const pick = (file: File | undefined) => file && start(async () => {
    setProblem(null); setScan(false);
    try { save(await readFile(file)); } catch (e) {
      let why = e instanceof CannotRead ? e.message : "We couldn't open this file. Paste the text of your CV below.";
      try {
        const read = await readScan(file, (words) => setStep(`This CV is a scan. ${words}`));
        if (read && read.length >= 40) { setText(read.slice(0, cvLength)); setScan(true); why = ""; }
      } catch (failed) { if (failed instanceof CannotReadPicture) why = `This CV is a scan. ${failed.message}`; }
      setStep(""); setProblem(why || null);
    }
  });
  return <section className="cv-add" aria-label="Add my CV">
    <label className="cv-drop" data-busy={busy || undefined}><FileUp size={26} aria-hidden="true" /><b>{busy ? "Reading your CV…" : "Choose my CV"}</b><span>PDF or Word (.docx)</span>
      <input type="file" className="sr-only" disabled={busy} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <p className="flex items-start gap-2 text-sm text-muted-foreground"><Lock size={15} className="mt-0.5 shrink-0" aria-hidden="true" />Your browser reads the file, so we never receive it. We keep only its text, and save the jobs in it to My experiences. Nobody else sees them, and nothing is sent to the AI.</p>
    <p role="status" className={step || scan ? "note" : "sr-only"}>{step || (scan && <><b>Your CV is a scan: a picture of text.</b> We read it on your device, and the text is below. Correct it, then press Use this text. Employers&apos; software can&apos;t read a scan, so export your CV again from Word, Google Docs or LaTeX before you send it.</>)}</p>
    <details open={scan || undefined}><summary>{scan ? "The text of your CV" : "Or paste its text"}</summary><label className="mt-2 block">Text of my CV<textarea rows={8} maxLength={cvLength} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <Button type="button" variant="outline" className="mt-3 h-11 px-5" disabled={busy || text.trim().length < 40} onClick={() => save({ body: text, source: "text", columns: null })}>Use this text</Button></details>
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
  </section>;
}

/** No CV yet: a first one from what the student already confirmed. Only their name is asked, the rest comes next (UX-107). */
function StartCv({ proof, links, asks, has42, save, busy }: { proof: Proof[]; links: string[]; asks: string[]; has42: boolean; save: (text: string) => void; busy: boolean }) {
  const [name, setName] = useState("");
  return <form className="cv-card" onSubmit={(e) => { e.preventDefault(); save(starterCv({ name, links, proof, asks, has42 })); }}>
    <h2>Start from my projects</h2><p>We put your confirmed projects and skills in a first version, the closest to this target first. You add your contacts and what you did in each project.</p>
    <label>Your full name<input required minLength={4} maxLength={46} pattern=".*\S\s+\S.*" title="First name and last name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
    <Button type="submit" className="h-11 w-fit px-5" disabled={busy}>{busy ? "Making it…" : "Make my first version"}</Button>
  </form>;
}

export function CvWorkspace({ cv, projects: own, targets, first, proof, links, role, internship, demand, research, has42, children }: { has42: boolean; children?: React.ReactNode; demand: Demand; research: Research[]; cv: Saved | null; projects: WriterProject[]; targets: CvTarget[]; first: string | null; proof: Proof[]; links: string[]; role: string | null; internship: boolean }) {
  const [view, setView] = useState<View>("check"), [targetId, setTargetId] = useState(first), [accepted, setAccepted] = useState<string[]>([]), [written, setWritten] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<string | null>(null), [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition(), [copied, setCopied] = useState(false), [picking, setPicking] = useState(false), top = useRef<HTMLDivElement>(null);
  const target = targets.find((one) => one.id === targetId) ?? targets[0], body = cv?.body ?? "";
  const confirmed = useMemo(() => { const all = new Map<string, string[]>(); for (const one of proof) for (const skill of one.skills) all.set(skill, [...(all.get(skill) ?? []), one.project]); return all; }, [proof]);
  const parsed = useMemo(() => readCv(body), [body]), file: CvFile = { source: cv?.source ?? "text", columns: cv?.columns ?? null };
  const goal = { role: target.role ?? role ?? target.label, company: target.company?.name ?? null, internship };
  const check = checkCv(body, file, target.skills, confirmed, goal.role), tailored = tailorCv(parsed, target.skills, proof, accepted, links, goal, written), after = checkCv(cvText(tailored), { ...file, columns: file.columns && 1 }, target.skills, confirmed, goal.role);
  const shown = useMemo(() => cv ? shownIn(body) : null, [cv, body]);
  const sorted = useMemo(() => { const has = (one: CvTarget) => Number(one.mine ?? false) * 2 + (shown && one.skills.length ? one.skills.filter((skill) => shown.has(skill)).length / one.skills.length : 0); return targets.toSorted((a, b) => a.group === "role" && b.group === "role" ? has(b) - has(a) : 0); }, [targets, shown]);
  // The address keeps the choice, so a reload or a shared link opens the same CV.
  const pick = (id: string) => { setTargetId(id); setAccepted([]); setCopied(false); setPicking(false); history.replaceState(null, "", id.startsWith("company:") ? `/cv?company=${encodeURIComponent(id.slice(8))}` : `/cv?for=${encodeURIComponent(id)}`); };
  if (!targetId) return <div className="cv" ref={top}><section className="cv-card" aria-labelledby="cv-who"><h2 id="cv-who">Who is this CV for?</h2>
    <p>Choose first. Then we {cv ? "check your CV for it, fix it and write the message" : "help you make the CV they look for"}.</p>
    <TargetPicker targets={sorted} target={null} pick={(id) => { pick(id); top.current?.scrollIntoView(); }} shown={shown} /></section></div>;
  const name = targetName(target), proven = target.skills.filter((skill) => confirmed.has(skill));
  const chosen = <details className="cv-card cv-for" open={picking} onToggle={(e) => setPicking(e.currentTarget.open)}>
    <summary><span>Your CV for</span>{target.company && <CompanyLogo name={target.company.name} logo={logoOf(target.company.id)} size="sm" />}<b>{name}</b><u>{picking ? "Close" : "Change"}</u></summary>
    <div><TargetPicker targets={sorted} target={target} pick={pick} shown={shown} /></div>
  </details>;
  if (!cv) return <div className="cv" ref={top}>{chosen}
    {target.skills.length > 0 && <section className="cv-card"><h2>What they look for</h2><p>{proven.length ? `You already proved ${proven.length} of ${target.skills.length}. Your CV must say them.` : "You haven't confirmed any of these yet. Say the ones you can explain."}</p>
      <ul className="tags">{target.skills.map((skill) => <li key={skill}>{skillLabel(skill)}{confirmed.has(skill) && " ✓"}<span className="sr-only">{confirmed.has(skill) && ", proven"}</span></li>)}</ul></section>}
    {proof.length > 0 && <StartCv proof={proof} links={links} asks={target.skills} has42={has42} busy={busy} save={(text) => start(async () => { const failed = await saveCvAction({ body: text, source: "text", columns: null }); setProblem(failed); if (!failed) setView("fix"); })} />}
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
    <h2>{proof.length > 0 ? "Or use the CV you have" : "Add the CV you have"}</h2><AddCv /></div>;
  const offers = targets.filter((one) => one.offer);
  const facts = (one: CvTarget) => ({ company: one.company!.name, internship, role, proof: proofFor(proof, one.skills), asks: one.skills.map(skillLabel), name: parsed.contact.name, phone: parsed.contact.phone, links: [...new Set([...parsed.contact.links, ...links])] });
  const go = (next: View) => { setView(next); top.current?.scrollIntoView(); }, save = (text: string) => start(async () => { const failed = await saveCvAction({ body: text, ...file }); setProblem(failed); if (!failed) setDraft(null); });
  const offered = tailored.suggestions.filter((one) => one.add.section !== "projects"), projects = tailored.suggestions.filter((one) => one.add.section === "projects").slice(0, 2), missing = missingContact(parsed).filter((kind) => !links.some((link) => siteOf(link) === kind));
  const skillAdds = offered.filter((one) => one.add.section === "skills"), otherAdds = offered.filter((one) => one.add.section !== "skills"), skillIds = skillAdds.map((one) => one.id);
  const todo = offered.filter((one) => !accepted.includes(one.id)), others = offers.filter((one) => one !== target).slice(0, 3);
  const choices = (all: CvTarget[]) => <ul className="cv-picks">{all.map((one) => <li key={one.id}><button type="button" onClick={() => { pick(one.id); top.current?.scrollIntoView(); }}>
    <CompanyLogo name={one.company!.name} logo={logoOf(one.company!.id)} size="sm" /><span><b>{one.label}</b><small>{one.company!.name}{one.tracked && ", you track it"}</small></span></button></li>)}</ul>;
  return <div className="cv" ref={top}>
    {chosen}
    <nav className="tabs cv-steps" aria-label="Three steps">{steps.map(([id, label], i) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}><b aria-hidden="true">{i + 1}</b>{label}</button>)}
      <button type="button" className="cv-edit" aria-current={view === "text" ? "page" : undefined} onClick={() => setView("text")}>Edit or replace</button></nav>

    {view === "check" && <><CvReview check={check} name={name} proven={new Set(confirmed.keys())} file={file} demand={demand} research={research} skills={target.skills} />
      <Button type="button" className="h-11 w-fit px-5" onClick={() => go("fix")}>Next: fix it <ArrowRight size={17} aria-hidden="true" /></Button></>}

    {view === "fix" && <>
      <ProjectWriter projects={own} cv={parsed} body={body} target={target.role ?? target.label} asks={target.skills} french={isFrench(parsed)} save={save} busy={busy} />
      <section className="cv-card"><div className="cv-score"><ScoreRing value={after.score} size="lg" label="Score after the changes" />
        <div className="grid gap-3"><div><h2>{after.score > check.score ? `From ${check.score}% to ${after.score}%` : todo.length ? "Ready to improve" : "Nothing to add here"}</h2>
          <p>{offered.length ? "Everything below comes from what you confirmed in your profile. Take off what you don't want." : "Your CV already says what you confirmed in your profile."}</p></div>
          {todo.length > 0 && <Button type="button" className="h-11 w-fit px-5" onClick={() => setAccepted(offered.map((one) => one.id))}><Sparkles size={17} aria-hidden="true" />{accepted.length ? "Add the rest" : todo.length === 1 ? "Add it" : `Add all ${todo.length}`}</Button>}</div></div>
        {tailored.moved.length > 0 && <ul className="cv-moved">{tailored.moved.map((line) => <li key={line}>{line}</li>)}</ul>}</section>
      <ContactCard key={body} missing={missing} body={body} save={save} busy={busy} />
      {offered.length > 0 && <Choices legend="What we add">{otherAdds.map((one) => <Choice key={one.id} type="checkbox" name={one.id} title={one.text} hint={one.why} checked={accepted.includes(one.id)}
        onChange={() => setAccepted((now) => now.includes(one.id) ? now.filter((id) => id !== one.id) : [...now, one.id])} />)}
        {skillAdds.length > 0 && <Choice type="checkbox" name="skills" title={skillAdds.length === 1 ? "Add a skill you confirmed" : `Add ${skillAdds.length} skills you confirmed`} hint={`${skillAdds.map((one) => one.add.section === "skills" ? one.add.line : "").join(", ")}. This target asks for them and your CV doesn't say them.`} checked={skillIds.every((one) => accepted.includes(one))}
          onChange={() => setAccepted((now) => skillIds.every((one) => now.includes(one)) ? now.filter((one) => !skillIds.includes(one)) : [...new Set([...now, ...skillIds])])} />}</Choices>}
      {projects.length > 0 && <section className="cv-card"><h2>Projects your CV leaves out</h2><p>Write one line on what you built, and it goes after your other projects.</p>
        <div className="cv-contact">{projects.map((one) => <label key={one.id}>{one.text}<small>{one.why}</small><input value={written[one.text] ?? ""} maxLength={200} placeholder="What it does, and what you did in it" onChange={(e) => setWritten({ ...written, [one.text]: e.target.value })} /></label>)}</div></section>}
      <h2>Lines to write better</h2>
      <BetterLines lines={check.lines} body={body} save={save} busy={busy} />
      <Button type="button" className="h-11 w-fit px-5" onClick={() => go("send")}>Next: send it <ArrowRight size={17} aria-hidden="true" /></Button>
    </>}

    {view === "send" && <>
      <ol className="do-steps">
        <li><b aria-hidden="true">1</b><div><h2>Save your CV</h2><p className="mb-4">It is tailored for {name}.</p>
          <div className="flex flex-wrap gap-3"><Button type="button" data-use="cv" className="h-11 px-5" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Print or save as PDF</Button>
            <Button type="button" data-use="cv" variant="outline" className="h-11 px-5" onClick={() => navigator.clipboard.writeText(cvText(tailored)).then(() => setCopied(true), () => setProblem("Your browser blocked the copy."))}>{copied ? "Copied" : "Copy the text"}</Button></div>
          <CvPage contact={tailored.contact} sections={tailored.sections} /></div></li>
        <li><b aria-hidden="true">2</b><div><h2>Send your message</h2>
          {target.company ? <MessageMaker key={target.id} facts={facts(target)} offers={target.offer ? [target.offer.title] : []} written={target.written} to={target.offer?.to ?? ""} first={target.offer ? "apply" : undefined} />
            : <><p className="mb-4">Choose where you apply, and the message is ready.</p>{offers.length > 0 ? choices(offers.slice(0, 3)) : <Link href="/companies" className="underline underline-offset-4">Choose a company</Link>}</>}</div></li>
        {target.company && others.length > 0 && <li><b aria-hidden="true">3</b><div><h2>Do the same for the next one</h2><p className="mb-4">One tap makes a new CV and a new message.</p>{choices(others)}</div></li>}
      </ol>
    </>}

    {view === "text" && <section className="cv-card"><h2>What we read</h2><p>If a line is missing or in the wrong place here, a recruiter&apos;s tool can miss it too. Correct it here, and in your own file.</p>
      <label>Text of my CV<textarea rows={18} maxLength={cvLength} value={draft ?? body} onChange={(e) => setDraft(e.target.value)} /></label>
      <div className="flex flex-wrap items-center gap-4"><Button type="button" className="h-11 px-5" disabled={busy || draft === null || draft === body} onClick={() => draft !== null && save(draft)}>{busy ? "Saving…" : "Save the text"}</Button>
        <details><summary>Delete my CV</summary><button type="button" className="min-h-11 text-destructive underline underline-offset-4" onClick={() => start(async () => setProblem(await deleteCvAction()))}>Delete for good, you can&apos;t undo it</button></details></div>
      <hr /><h3>Use another file</h3><AddCv onSaved={() => { setDraft(null); setView("check"); }} /></section>}
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
    {children}
  </div>;
}
