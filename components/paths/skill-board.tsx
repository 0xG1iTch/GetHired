import { Check, Plus } from "lucide-react";
import { skillLabel } from "@/lib/skills";
import type { RoleStanding } from "@/services/roles";
import { rounded } from "./role-score";

/** One tile per skill of a role: filled when the student shows it, dashed with its points when they don't yet. */
export function SkillBoard({ role }: { role: RoleStanding }) {
  const missing = role.next.filter((step) => !step.again);
  return <ul className="skill-board">
    {role.shown.map(({ skill, projects }) => <li key={skill} data-on=""><Check size={17} aria-hidden="true" /><div className="min-w-0"><strong>{skillLabel(skill)}</strong>
      <small>{projects.length ? `${projects.slice(0, 2).join(", ")}${projects.length > 2 ? ` and ${projects.length - 2} more` : ""}` : "Confirmed by you"}</small></div></li>)}
    {missing.map((step) => <li key={step.skill}><Plus size={17} aria-hidden="true" /><div className="min-w-0"><strong>{skillLabel(step.skill)}</strong><small>Not shown yet, +{Math.max(1, rounded(step.score) - rounded(role.score))} points</small></div></li>)}
  </ul>;
}
