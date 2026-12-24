// Mohamed · PROD-13/14. Derive a briefing from the same authorized snapshot as the tracker.
import { opportunityAdvice, labels, priority } from "@/lib/opportunity-advice";
import { liveFirst } from "./ranking";
import type { loadCareer } from "./career";
import { skillLabel } from "@/lib/skills";

type Snapshot = Pick<Awaited<ReturnType<typeof loadCareer>>, "summary" | "matches" | "decisions" | "hasEvidence">;
type Role = Snapshot["summary"]["recommendations"][number];

type Move = { jobId?:string; kind: string; title: string; detail: string; href: string; label: string };

/** `names`: company names on screen, by id. */
export function workspace({ summary, matches, hasEvidence }: Snapshot, names: Record<string, string> = {}) {
  const { applications, recommendations, path, plan } = summary;
  const company = (id: string) => names[id] ?? id.replaceAll("-", " ");
  const roleName = (role: Pick<Role, "title" | "isFictional" | "companyId">) => (role.isFictional ? "Demo · " : "") + role.title + " at " + company(role.companyId);
  const byId = new Map(matches.map(m => [m.job.id, m]));
  const shortlist = recommendations.flatMap(role => {
    const match = byId.get(role.jobId);
    return match ? [{ role, match, advice: opportunityAdvice(match) }] : [];
  });
  // Preserve the ranked order within each action, including same-field 1337 tie breaks.
  shortlist.sort((a,b) => priority[a.advice.kind] - priority[b.advice.kind]);
  const pool = liveFirst(matches);
  const reviewed = pool.length;
  const counts = {apply:0, investigate:0, prepare:0, skip:0};
  for (const item of shortlist) counts[item.advice.kind]++;
  const tracked = new Map(applications.flatMap(a => a.next && a.role ? [[a.role.companyId, a.role] as const] : []));
  const alternatives = new Set(shortlist.filter(item => item.advice.kind !== "skip").map(item => item.role.companyId));
  const monitoring = [...tracked].filter(([id]) => !alternatives.has(id)).map(([id, role]) => ({
    id, name:company(id), demo:role.isFictional,
  }));
  const summaryStats = { reviewed, counts, demo: !!pool[0]?.job.isFictional, monitoring,
    rejected: applications.some(a => a.stage === "rejected" && a.role && a.role.isFictional === pool[0]?.job.isFictional),
    goalMet: summary.goalMet, next: plan[0] ?? null };
  const active = applications.filter(a => a.next).sort((a, b) =>
    (a.followUp ?? "9999").localeCompare(b.followUp ?? "9999") || a.jobId.localeCompare(b.jobId));
  const due = active.filter(a => a.due);

  // Every move that applies today, the most useful one first. The student can take any of them.
  const moves: Move[] = [];
  const interview = active.find(a => a.stage === "interview" && a.role)?.role;
  if (interview) moves.push({
    kind: "interview", jobId:interview.jobId, title: "Rehearse your interview.", detail: roleName(interview) + ". Practise one project decision and the trade-off you made.",
    href: interview.href + "?back=/agent#practice", label: "Start practice",
  });
  const reminder = due[0];
  if (reminder) moves.push({
    kind: "follow-up", jobId:reminder.jobId, title: "Check for a reply.",
    detail: (reminder.role ? roleName(reminder.role) : "Listing unavailable") + " · Follow-up due " + reminder.followUp + ". Update the stage or pick another date.",
    href: "/applications#entry-" + reminder.jobId, label: "Review follow-up",
  });
  if (!hasEvidence) moves.push({
    kind: "evidence", title: "What did you build?",
    detail: "Choose a project and confirm one skill you used yourself. I’ll use that evidence to explain your matches.",
    href: "/settings/projects", label: "Review my projects",
  });
  if (!path) moves.push({
    kind: "path", title: "Choose a direction.", detail: "See how close you are to every role, then choose where to focus your search.",
    href: "/roadmap", label: "Compare roles",
  });
  const first = shortlist.find(item => item.advice.kind !== "skip")?.role;
  if (first) moves.push({
    kind: "investigate", title: labels[shortlist[0].advice.kind] + " · " + first.title,
    detail: (first.isFictional ? "Fictional listing · " : "") + company(first.companyId) + ", a " + Math.round(first.fit) + "% fit. " + first.reason + "." +
      (first.missing.length ? " It also asks for " + skillLabel(first.missing[0]) + "." : ""),
    href: first.href + "?back=/agent", label: "Investigate role",
  });
  const saved = active.find(a => a.stage === "saved" && a.role)?.role;
  if (saved) moves.push({ kind: "saved", title: "Revisit a saved role.", detail: roleName(saved), href: saved.href + "?back=/agent", label: "Review role" });
  if (plan[0]) moves.push({
    kind: "practice", title: "Practise " + skillLabel(plan[0].skill) + ".", detail: plan[0].steps[0], href: "/roadmap#next", label: "See the steps",
  });
  moves.push({
    kind: "search", title: "Review your search.",
    detail: moves.length ? "Change your role, your cities or the type of work you want." : "No unseen matches to recommend right now. Review your preferences or browse all available roles.",
    href: "/settings/career", label: "Review preferences",
  });
  return { action: moves[0], moves, shortlist, active, due, summaryStats };
}
