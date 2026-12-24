import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { skillLabel } from "@/lib/skills";
import { exercise } from "@/services/exercises";
import type { Proof } from "@/services/ranking";

/** What the listing names, split into what the student shows (and where) and what is still missing (and how to show it). */
export function ProofList({ items }: { items: Proof[] }) {
  return <ul className="proof">{items.map(({ skill, projects }) => (
    <li key={skill}>
      {projects ? <Check size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
      <div className="min-w-0"><strong>{skillLabel(skill)}</strong> <span className="text-sm" data-have={projects ? "" : undefined} data-miss={projects ? undefined : ""}>{projects ? "You show it" : "You don't show it yet"}</span>
        {projects ? projects.length > 0 && <p className="text-sm text-muted-foreground">In {projects.slice(0, 3).join(", ")}{projects.length > 3 && ` and ${projects.length - 3} more`}</p>
          : <details className="text-sm"><summary className="w-fit cursor-pointer py-1 underline underline-offset-4">How to show it</summary>
              <p>{exercise(skill)}</p><p className="mt-1">Already used it? <Link href="/settings/projects" className="text-primary underline">Add it to your skills</Link>.</p></details>}
      </div>
    </li>))}</ul>;
}

const line = (skills: string[]) => skills.slice(0, 4).map(skillLabel).join(", ") + (skills.length > 4 ? ` and ${skills.length - 4} more` : "");
/** The same facts in two short lines, for a card. `bonus` is what the listing calls a plus. */
export function ProofSummary({ skills, tasks, bonus = [] }: { skills: Proof[]; tasks: Proof[]; bonus?: string[] }) {
  const all = [...skills, ...tasks];
  const shown = all.filter((p) => p.projects).map((p) => p.skill), missing = all.filter((p) => !p.projects).map((p) => p.skill);
  return <dl className="proof-summary">
    {shown.length > 0 && <div><dt data-have="">You show</dt><dd>{line(shown)}</dd></div>}
    {missing.length > 0 && <div><dt data-miss="">You don&apos;t show yet</dt><dd>{line(missing)}</dd></div>}
    {!all.length && (bonus.length ? <div><dt>Nice to have</dt><dd>{line(bonus)}</dd></div>
      : <div><dt>Skills</dt><dd>This employer names no skill we know. Read the full offer before you apply.</dd></div>)}
  </dl>;
}
