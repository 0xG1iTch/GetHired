"use client";
import { useActionState, useState, useTransition } from "react";
import { CheckIcon } from "lucide-react";
import { addByHandAction, confirmAllAction, removeProjectAction, saveSkillsAction, type ActionState } from "@/app/(app)/profile/actions";
import { Button } from "@/components/ui/button";
import { skillLabel } from "@/lib/skills";
import type { ProjectCard } from "@/services/project-skills";

function Chip({ skill, on, onChange }: { skill: string; on: boolean; onChange: (on: boolean) => void }) {
  return <label className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 ${on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary"}`}>
    <input type="checkbox" name="skill" value={skill} checked={on} onChange={e => onChange(e.target.checked)} className="sr-only" />
    {on && <CheckIcon className="size-4" aria-hidden />}{skillLabel(skill)}
  </label>;
}

function Chips({ skills, on, toggle }: { skills: string[]; on: Set<string>; toggle: (skill: string, on: boolean) => void }) {
  return <div className="flex flex-wrap gap-2">{skills.map(skill => <Chip key={skill} skill={skill} on={on.has(skill)} onChange={value => toggle(skill, value)} />)}</div>;
}

function useTicks(initial: string[]) {
  const [on, setOn] = useState(() => new Set(initial));
  const toggle = (skill: string, value: boolean) => setOn(previous => { const next = new Set(previous); if (value) next.add(skill); else next.delete(skill); return next; });
  return { on, toggle, clear: () => setOn(new Set()) };
}

/** Two steps, because the skills confirmed on it go too. */
function Remove({ id, label }: { id: string; label: string }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  if (!asking) return <button type="button" className="text-sm underline" aria-label={`Remove ${label}`} onClick={() => setAsking(true)}>Remove</button>;
  return <span role="group" aria-label={`Remove ${label}`} className="flex flex-wrap gap-x-3 text-sm">Remove it and its skills?
    <button type="button" className="text-destructive underline" disabled={pending} onClick={() => start(async () => setState(await removeProjectAction(id)))}>{pending ? "Removing…" : "Yes, remove"}</button>
    <button type="button" className="underline" disabled={pending} onClick={() => setAsking(false)}>Keep it</button>
    {state && !state.ok && <span role="alert">{state.message}</span>}</span>;
}

/** Give it a key made of its chips, so it starts again when the saved skills change. */
export function SkillCard({ card, skills }: { card: ProjectCard; skills: string[] }) {
  const listed = (...states: string[]) => card.chips.filter(chip => states.includes(chip.state)).map(chip => chip.skill).toSorted();
  const saved = listed("confirmed");
  const main = listed("confirmed", "suggested");
  const offered = listed("optional", "rejected");
  const { on, toggle } = useTicks(main);
  const [more, setMore] = useState(!card.chips.length);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const changed = card.waiting > 0 || on.size !== saved.length || saved.some(skill => !on.has(skill));
  const reasons = card.chips.filter(chip => chip.state !== "optional" && chip.state !== "rejected");
  return <li className="grid gap-4 rounded-lg border bg-card p-5">
    <div>
      <h3 className="text-lg font-semibold break-words">{card.name}</h3>
      <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">{card.links.map(link => <span key={link.id} className="flex flex-wrap gap-x-2">{link.url
        ? <a href={link.url} target="_blank" rel="noreferrer" className="underline">{link.label}</a>
        : link.label}{link.removable && <Remove id={link.id} label={link.label} />}</span>)}</p>
    </div>
    <fieldset className="grid gap-4">
      <legend className="sr-only">Skills you used in {card.name}</legend>
      {main.length > 0 && <Chips skills={main} on={on} toggle={toggle} />}
      {offered.length > 0 && <div className="grid gap-2"><p className="text-sm">Did you also use any of these?</p><Chips skills={offered} on={on} toggle={toggle} /></div>}
      {more && <div className="grid gap-2"><p className="text-sm">All other skills</p>
        <Chips skills={skills.filter(skill => !main.includes(skill) && !offered.includes(skill))} on={on} toggle={toggle} /></div>}
    </fieldset>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Button type="button" className="h-11 px-5" disabled={pending || !changed} onClick={() => start(async () => setState(await saveSkillsAction(card.id, [...on])))}>
        {pending ? "Saving…" : !changed ? "Saved" : card.waiting ? `Confirm ${on.size} ${on.size === 1 ? "skill" : "skills"}` : "Save changes"}
      </Button>
      {!more && <button type="button" className="min-h-11 text-sm text-primary underline" onClick={() => setMore(true)}>Add another skill</button>}
      {reasons.length > 0 && <details className="text-sm"><summary className="cursor-pointer py-2 underline">Why these skills?</summary>
        <ul className="grid gap-1 pt-1">{reasons.map(chip => <li key={chip.skill}><strong>{skillLabel(chip.skill)}:</strong> {chip.why}</li>)}</ul></details>}
    </div>
    {state && !state.ok && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
  </li>;
}

export function ConfirmAll({ count }: { count: number }) {
  const [state, action, pending] = useActionState(confirmAllAction, null);
  return <form action={action} className="grid gap-2">
    {count > 0 && <Button type="submit" size="lg" className="h-11 w-fit px-5" disabled={pending}>{pending ? "Confirming…" : `Yes, confirm all ${count}`}</Button>}
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}

export function ByHand({ skills }: { skills: string[] }) {
  const { on, toggle, clear } = useTicks([]);
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState(async (previous: ActionState, form: FormData) => {
    const result = await addByHandAction(previous, form);
    if (result?.ok) { clear(); setName(""); }
    return result;
  }, null);
  return <form action={action} className="grid gap-4 rounded-lg border p-5">
    <label className="grid gap-1 font-medium">Project name (optional)
      <input name="name" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} className="h-11 w-full max-w-md rounded-md border border-input bg-background px-3 font-normal" />
      <span className="text-sm font-normal text-muted-foreground">Leave it empty if you learned the skill in a course, at work or on your own.</span>
    </label>
    <fieldset className="grid gap-2"><legend className="mb-2 font-medium">Skills</legend><Chips skills={skills} on={on} toggle={toggle} /></fieldset>
    <Button type="submit" className="h-11 w-fit px-5" disabled={pending || !on.size}>{pending ? "Adding…" : "Add"}</Button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
