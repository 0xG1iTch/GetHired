"use client";
import { useId, useState } from "react";
import { CheckIcon, Plus } from "lucide-react";
import { knownSkills, searchSkills, skillGroups, skillLabel, skillsIn, toSkill } from "@/lib/skills";

export function SkillChip({ skill, on, onChange }: { skill: string; on: boolean; onChange: (on: boolean) => void }) {
  return <label className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 ${on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary"}`}>
    <input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} className="sr-only" />
    {on && <CheckIcon className="size-4" aria-hidden />}{skillLabel(skill)}
  </label>;
}
export function SkillChips({ skills, on, toggle }: { skills: readonly string[]; on: ReadonlySet<string>; toggle: (skill: string, on: boolean) => void }) {
  return <div className="flex flex-wrap gap-2">{skills.map(skill => <SkillChip key={skill} skill={skill} on={on.has(skill)} onChange={value => toggle(skill, value)} />)}</div>;
}
/** What the server receives: skills we compare with offers, and the student's own ones, named separately so a typo never passes as known. */
export function SkillFields({ on, known, custom }: { on: ReadonlySet<string>; known: string; custom: string }) {
  return <>{[...on].map(skill => <input key={skill} type="hidden" name={knownSkills.has(skill) ? known : custom} value={skill} />)}</>;
}

/** Three ways to add a skill: search it, let us find it in a text, or browse. The text stays on the device. */
export function SkillPicker({ on, toggle, label, hide = [], own: allowOwn = true }: { on: ReadonlySet<string>; toggle: (skill: string, on: boolean) => void; label: string; hide?: readonly string[]; own?: boolean }) {
  const id = useId();
  const [typed, setTyped] = useState(""), [text, setText] = useState(""), [found, setFound] = useState<string[] | null>(null);
  const wanted = typed.trim(), slug = toSkill(wanted);
  const matches = wanted ? searchSkills(wanted).filter(skill => !hide.includes(skill)) : [];
  const own = allowOwn && slug && !knownSkills.has(slug) && !on.has(slug) ? slug : null;
  const add = (skill: string) => { toggle(skill, true); setTyped(""); };
  return <div className="grid gap-3">
    <div>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input id={id} type="search" value={typed} maxLength={60} autoComplete="off" placeholder="Docker, réseaux, Figma…" className="mt-1 h-11 w-full max-w-md rounded-md border border-input bg-background px-3"
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key !== "Enter") return; e.preventDefault(); const pick = slug && (knownSkills.has(slug) || (allowOwn && !matches.length)) ? slug : matches[0]; if (pick) add(pick); }} />
    </div>
    <div aria-live="polite" className="empty:hidden">
      {matches.length > 0 && <SkillChips skills={matches} on={on} toggle={(skill, value) => { toggle(skill, value); if (value) setTyped(""); }} />}
      {own && <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md border border-dashed border-primary px-3 text-sm" onClick={() => add(own)}><Plus size={15} aria-hidden="true" />Add “{wanted}” as a new skill</button>}
      {wanted && !matches.length && !own && !(slug && on.has(slug)) && <p className="text-sm">{allowOwn ? "Write a skill in 2 to 40 letters." : "We don't know this one. Add it to the required skills if the offer asks for it."}</p>}
    </div>
    <details className="text-sm"><summary className="w-fit cursor-pointer py-2 underline">Find skills in a text</summary>
      <div className="grid gap-2 pt-1">
        <label>Paste a CV, a README, a course page or a job description
          <textarea rows={4} maxLength={20000} value={text} onChange={e => { setText(e.target.value); setFound(null); }} className="mt-1 block w-full rounded-md border border-input bg-background p-3" /></label>
        <p className="text-muted-foreground">It is read on your device and never sent.</p>
        <button type="button" className="min-h-11 w-fit rounded-md border px-4" disabled={text.trim().length < 3} onClick={() => setFound(skillsIn(text))}>Find skills</button>
        {found && <div role="status" className="grid gap-2">{found.length
          ? <><p>We found {found.length}. Tick the ones that are right.</p><SkillChips skills={found} on={on} toggle={toggle} />
            <button type="button" className="min-h-11 w-fit underline" onClick={() => found.forEach(skill => toggle(skill, true))}>Tick all {found.length}</button></>
          : <p>We recognise no skill in this text. Search for it above, or add it as a new one.</p>}</div>}
      </div>
    </details>
    <details className="text-sm"><summary className="w-fit cursor-pointer py-2 underline">Browse all skills</summary>
      <div className="grid gap-4 pt-1">{skillGroups.map(([name, skills]) => <fieldset key={name}><legend className="mb-2 font-medium">{name}</legend>
        <SkillChips skills={skills.filter(skill => !hide.includes(skill))} on={on} toggle={toggle} /></fieldset>)}</div></details>
  </div>;
}
