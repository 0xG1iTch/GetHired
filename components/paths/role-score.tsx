import { proofText, skillLabel } from "@/lib/skills";
import "./roles.css";
import type { RoleLink, RoleStep } from "@/services/roles";

export const rounded = (score: number) => Math.round(score);
export function RoleScore({ score, label = "How close you are" }: { score: number; label?: string }) {
  return <div className="role-score"><p><strong>{rounded(score)}</strong> / 100</p>
    <div className="meter" role="img" aria-label={`${label}: ${rounded(score)} out of 100`}><span style={{ flexGrow: 1 }}><i style={{ width: `${score}%` }} /></span></div></div>;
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
/** Why a skill comes first, in the same words on every page. */
export const whyNext = (offers: number) => `${offers === 0 ? "It is the priority you chose" : offers === 1 ? "One of your live offers asks for it" : `${offers} of your live offers ask for it`}, and none of your projects shows it yet.`;
export const stepText = (step: RoleStep) => `${skillLabel(step.skill)}${step.again ? " in a second project" : ""} brings you to ${rounded(step.score)}`;
export function linkText(link: Pick<RoleLink, "keep" | "have" | "add">): string {
  return `Both use ${listed(link.keep)}. ${link.add.length ? `You would add ${listed(link.add)}.` : "You already show everything else it needs."}${link.add.length && link.have.length ? ` You already show ${listed(link.have)}.` : ""}`;
}
