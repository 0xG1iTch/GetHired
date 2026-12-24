import { ScoreRing } from "@/components/ui/score-ring";
import { proofText, skillLabel } from "@/lib/skills";
import "./roles.css";
import type { RoleLink, RoleStep } from "@/services/roles";

export const rounded = (score: number) => Math.round(score);
export function RoleScore({ score, size }: { score: number; size?: "sm" | "md" | "lg" }) {
  return <ScoreRing value={score} size={size} label="How close you are" />;
}
export function listed(skills: readonly string[], max = 3): string {
  const names = skills.slice(0, max).map(skillLabel), more = skills.length - names.length;
  if (more > 0) return `${names.join(", ")} and ${more} more`;
  return names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
/** "Docker (Inception, ft_transcendence)": the proof next to the skill. */
export function shownText(shown: readonly { skill: string; projects: readonly string[] }[], max = 4): string {
  return proofText(shown.map(({ skill, projects }) => ({ skill: skillLabel(skill), projects })), max);
}
export const stepText = (step: RoleStep) => `${skillLabel(step.skill)}${step.again ? " in a second project" : ""} brings you to ${rounded(step.score)}%`;
export function linkText(link: Pick<RoleLink, "keep" | "have" | "add">): string {
  return `${link.keep.length ? `Both use ${listed(link.keep)}. ` : ""}${link.add.length ? `You would add ${listed(link.add)}.` : "It needs no other main skill."}${link.add.length && link.have.length ? ` You already show ${listed(link.have)}.` : ""}`;
}
