"use client";
import { useActionState, useState } from "react";
import { importRepositoriesAction, refreshGithubAction } from "@/app/(app)/profile/import-actions";
import { Button } from "@/components/ui/button";
import type { ImportChoices } from "@/services/projects";
import { projectKey } from "@/services/project-skills";
function SameAs({ name, projects, value, onChange }: { name: string; projects: ImportChoices["projects42"]; value: string; onChange: (id: string) => void }) {
  if (!projects.length) return null;
  return <label className="flex flex-wrap items-center gap-2 text-sm">Same work as this 42 project:
    <select name={name} value={value} onChange={e => onChange(e.target.value)} className="h-11 max-w-full rounded-md border border-input bg-background px-3">
      <option value="">None, it’s a separate project</option>
      {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  </label>;
}
export function RepositoryPicker({ repositories, projects42 }: ImportChoices) {
  const [state, action, pending] = useActionState(importRepositoriesAction, null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [same, setSame] = useState<Record<string, string>>(() => Object.fromEntries(repositories.map(r => [r.name, r.sameAs ?? ""])));
  const [team, setTeam] = useState("");
  const [find, setFind] = useState("");
  const count = Object.values(picked).filter(Boolean).length + (team.trim() ? 1 : 0);
  return <form action={action} className="grid gap-6">
    {repositories.length > 8 && <label className="grid gap-1 font-medium">Find a repository
      <input value={find} onChange={e => setFind(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} className="h-11 w-full rounded-md border border-input bg-background px-3 font-normal" />
    </label>}
    {/* Filtered rows are only hidden, so a tick is never lost. */}
    <ul className="divide-y border-y">{repositories.map(r => <li key={r.name} hidden={!r.name.toLowerCase().includes(find.trim().toLowerCase())} className="grid gap-2 py-3 [&[hidden]]:hidden">
      <label className="flex min-h-11 items-center gap-3">
        <input name="repository" type="checkbox" value={r.name} checked={Boolean(picked[r.name])} onChange={e => setPicked({ ...picked, [r.name]: e.target.checked })} />
        <span className="min-w-0 break-words font-medium">{r.name}</span>
        {r.added && <span className="text-sm text-muted-foreground">Already added. Tick it to read it again.</span>}
        {!r.added && r.sameAs && <span className="text-sm text-muted-foreground">Looks like your {projects42.find(p => p.id === r.sameAs)?.name}</span>}
        {r.fork && <span className="text-sm text-muted-foreground">Fork: a copy of someone’s project</span>}
      </label>
      {picked[r.name] && <SameAs name={`same:${r.name}`} projects={projects42} value={same[r.name] ?? ""} onChange={id => setSame({ ...same, [r.name]: id })} />}
    </li>)}</ul>
    {!repositories.length && <p>You have no public repositories on GitHub.</p>}
    <div className="grid gap-2">
      <label className="grid gap-1 font-medium">Team project on someone else’s account?
        <input name="team" value={team} placeholder="https://github.com/teammate/ft_transcendence" className="h-11 w-full rounded-md border border-input bg-background px-3 font-normal"
          onChange={e => {
            setTeam(e.target.value);
            const key = projectKey(e.target.value.trim().replace(/\/$/, "").split("/").at(-1)?.replace(/\.git$/, "") ?? "");
            const match = key && projects42.find(p => projectKey(p.name) === key);
            if (match) setSame({ ...same, team: match.id });
          }} />
      </label>
      <p className="text-sm text-muted-foreground">Paste its link. It must be public, and GitHub must list you as a contributor.</p>
      {team.trim() && <SameAs name="same:team" projects={projects42} value={same.team ?? ""} onChange={id => setSame({ ...same, team: id })} />}
    </div>
    <div className="grid gap-3">
      <Button type="submit" size="lg" className="h-11 w-fit px-5" disabled={pending || !count || count > 10}>
        {pending ? "Reading your code. This can take 30 seconds…" : count ? `Add ${count} and find my skills` : "Add and find my skills"}
      </Button>
      {count > 10 && <p role="alert">Choose up to ten at a time.</p>}
      {state && <p role="alert">{state.message}</p>}
    </div>
  </form>;
}
export function RefreshGithub() {
  const [state, action, pending] = useActionState(refreshGithubAction, null);
  return <form action={action}>
    <button type="submit" className="text-primary underline" disabled={pending}>
      {pending ? "Refreshing…" : "Refresh my chosen repositories"}
    </button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
