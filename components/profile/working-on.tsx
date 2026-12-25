"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { type ActionState, saveStageAction } from "@/app/(app)/profile/actions";
import { Button } from "@/components/ui/button";
import { type Stage, stages } from "@/lib/public-profile";

export type StagedProject = { id: string; name: string; onGithub: boolean; waiting: number; stage: Stage | null; about: string | null };
const all = Object.entries(stages) as [Stage, string][];
const input = "mt-1 block h-11 w-full rounded-md border border-input bg-background px-3 font-normal";

/** What a finished project still needs before it helps them. */
function Next({ one }: { one: StagedProject }) {
  if (one.stage !== "finished") return null;
  if (!one.onGithub) return <p>Well done. Put the code on GitHub, then <Link href="/settings/projects/import">add it here</Link>. We read it and suggest the skills it shows.</p>;
  return one.waiting ? <p>Well done. Confirm its skills below, then <Link href="/cv">write it for your CV</Link>.</p> : <p>Well done. Now <Link href="/cv">write it for your CV</Link>.</p>;
}

/** The projects a student is planning, working on or has finished (UX-102). */
export function WorkingOn({ projects }: { projects: StagedProject[] }) {
  const mine = projects.filter((one) => one.stage), others = projects.filter((one) => !one.stage);
  const [id, setId] = useState(""), [name, setName] = useState(""), [about, setAbout] = useState(""), [stage, setStage] = useState<Stage>("working"), [state, setState] = useState<ActionState>(null), [busy, start] = useTransition();
  const save = (value: object, after?: () => void) => start(async () => { const result = await saveStageAction(value); setState(result); if (result?.ok) after?.(); });
  return <section aria-labelledby="working" id="working-on" className="working-on">
    <h2 id="working" className="text-xl font-semibold">What I&apos;m working on</h2>
    {mine.length > 0 && <ul>{mine.map((one) => <li key={one.id}>
      <div><h3>{one.name}</h3>{one.about && <p>{one.about}</p>}</div>
      <fieldset disabled={busy}><legend className="sr-only">Where {one.name} stands</legend>{all.map(([key, label]) => <button key={key} type="button" aria-pressed={one.stage === key} onClick={() => save({ projectId: one.id, name: "", stage: key, about: one.about ?? "" })}>{label}</button>)}
        <button type="button" className="working-off" aria-label={`Take ${one.name} off this list`} onClick={() => save({ projectId: one.id, name: "", stage: null, about: "" })}>Take off</button></fieldset>
      <Next one={one} /></li>)}</ul>}
    <details open={!mine.length || undefined}><summary>{mine.length ? "Add another project" : "Pick a project"}</summary>
      <form onSubmit={(e) => { e.preventDefault(); save({ projectId: id || null, name, stage, about }, () => { setId(""); setName(""); setAbout(""); }); }}>
        <label>Project<select className={input} value={id} onChange={(e) => setId(e.target.value)}><option value="">A new project</option>{others.map((one) => <option key={one.id} value={one.id}>{one.name}</option>)}</select></label>
        {!id && <label>Its name<input className={input} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>}
        <label>Its idea, in one line<input className={input} maxLength={160} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Helps families plan their meals for the week" /></label>
        <label>Where it stands<select className={input} value={stage} onChange={(e) => setStage(e.target.value as Stage)}>{all.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <Button type="submit" className="h-11 w-fit px-5" disabled={busy}>{busy ? "Saving…" : "Add it"}</Button>
      </form></details>
    <p className="text-sm text-muted-foreground">Only you see this, until you tick My projects in <Link href="/settings/profile">your public profile</Link>.</p>
    <div role="status">{state && <p className={state.ok ? "text-[var(--have)]" : "text-destructive"}>{state.message}</p>}</div>
  </section>;
}
