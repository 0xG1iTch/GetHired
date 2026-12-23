// Personal data stays in the authenticated guided response, never a model message.
import type { Viewer } from "@/lib/contracts";
import { skillLabel } from "@/lib/skills";
import { readCareer } from "@/services/career";

export function brief(c: Awaited<ReturnType<typeof readCareer>>, topic: "learning"|"updates"|"tracking"|"memory") {
  const lines: string[] = [];
  const label = (r: typeof c.companies[number]) =>
    (r.isFictional ? "Fictional · " : "") + r.title + " at " + r.companyId + " (" + r.href + ")";
  if (topic === "memory" || topic === "learning") {
    lines.push([c.path, c.preferences.engagement, ...c.preferences.cities].filter(Boolean).join(" · "));
    if (c.goal) lines.push("Goal · " + skillLabel(c.goal.skill) + (c.goalMet ? " confirmed" : c.goal.targetDay ? " by " + c.goal.targetDay : ""));
    if (topic === "memory") lines.push(c.applications.length + " tracked, " + c.dismissed.length + " dismissed.");
    if (topic === "learning") {
      for (const p of c.plan) lines.push("Week " + p.week + " · " + skillLabel(p.skill), ...p.steps, ...p.sources.map(label));
      if (!c.plan.length) lines.push("No uncovered skills in your current targets. Confirm a project or choose a new goal.");
    }
  }
  if (topic === "updates") {
    for (const r of c.recommendations.slice(0, 5)) lines.push(label(r) + " · " + r.reason + (r.missing.length ? ". Practise " + skillLabel(r.missing[0]) : ""));
    if (!c.recommendations.length) lines.push("No new matching openings right now.");
    if (c.companies.length) lines.push("Best role at each company in shortlist order", ...c.companies.map(label));
  }
  for (const a of c.applications) {
    if (topic !== "tracking" && !a.due) continue;
    lines.push([a.role ? label(a.role) : "Listing unavailable", a.stage, a.followUp && (a.due ? "Due " : "Follow up ") + a.followUp, a.next].filter(Boolean).join(" · "));
  }
  if (topic === "tracking") {
    if (!c.applications.length) lines.push("No tracked applications yet.");
    if (c.practice) lines.push(c.practice.action, c.practice.why, ...c.practice.sources.map(s => s.href));
  }
  return lines.join("\n");
}

// Append directly to the student's stream, outside the inference loop (ARCH-27).
export async function notices(viewer: Viewer, scope?: "42"|"morocco") {
  const c = await readCareer(viewer, scope);
  const due = c.applications.filter(a => a.due).length;
  const first = c.recommendations[0];
  const lines: string[] = [];
  if (due) lines.push("Follow-ups due: " + due + ". Ask about your applications.");
  if (first) lines.push("Unseen match · " + (first.isFictional ? "Fictional · " : "") +
    first.title + " · " + first.reason + " (" + first.href + ")");
  if (c.plan.length) lines.push("Next skill · " + skillLabel(c.plan[0].skill) + ". Ask for your action plan.");
  return lines.join("\n");
}
