// Mohamed · PROD-13/14. Derive a briefing from the same authorized snapshot as the tracker.
import type { loadCareer } from "./career";
import { skillLabel } from "@/lib/skills";
import { prioritize, checks } from "./strategy";
import { liveFirst } from "./ranking";

type Snapshot = Pick<Awaited<ReturnType<typeof loadCareer>>, "summary" | "matches" | "decisions" | "hasEvidence">;
type Role = Snapshot["summary"]["recommendations"][number];

type Move = { kind: string; title: string; detail: string; href: string; label: string };

/** `names`: company names on screen, by id. */
export function workspace({ summary, matches, decisions, hasEvidence }: Snapshot, names: Record<string, string> = {}) {
  const { applications, recommendations, path, plan } = summary;
  const company = (id: string) => names[id] ?? id.replaceAll("-", " ");
  const roleName = (role: Pick<Role, "title" | "isFictional" | "companyId">) => (role.isFictional ? "Demo · " : "") + role.title + " at " + company(role.companyId);
  const handled = new Set(decisions.map(d => d.jobId));
  const byId = new Map(matches.map(m => [m.job.id, m]));
  const shortlist = recommendations.flatMap(role => {
    const match = byId.get(role.jobId);
    return match ? [{ role, match }] : [];
  });
  const listed = new Set(shortlist.map(s => s.role.jobId));
  const questions = prioritize(liveFirst(matches), handled).filter(m => m.eligibility === "needs-confirmation" &&
    !listed.has(m.job.id));
  const active = applications.filter(a => a.next).sort((a, b) =>
    (a.followUp ?? "9999").localeCompare(b.followUp ?? "9999") || a.jobId.localeCompare(b.jobId));
  const due = active.filter(a => a.due);

  // Every move that applies today, the most useful one first. The student can take any of them.
  const moves: Move[] = [];
  const interview = active.find(a => a.stage === "interview" && a.role)?.role;
  if (interview) moves.push({
    kind: "interview", title: "Rehearse your interview.", detail: roleName(interview) + ". Practise one project decision and the trade-off you made.",
    href: interview.href + "?back=/agent#practice", label: "Start practice",
  });
  const reminder = due[0];
  if (reminder) moves.push({
    kind: "follow-up", title: "Check for a reply.",
    detail: (reminder.role ? roleName(reminder.role) : "Listing unavailable") + " · Follow-up due " + reminder.followUp + ". Update the stage or pick another date.",
    href: "/applications#entry-" + reminder.jobId, label: "Review follow-up",
  });
  if (!hasEvidence) moves.push({
    kind: "evidence", title: "What did you build?",
    detail: "Choose a project and confirm one skill you used yourself. I’ll use that evidence to explain your matches.",
    href: "/profile", label: "Review my projects",
  });
  if (!path) moves.push({
    kind: "path", title: "Choose a direction.", detail: "See how close you are to every role, then choose where to focus your search.",
    href: "/paths", label: "Compare roles",
  });
  const first = shortlist[0]?.role;
  if (first) moves.push({
    kind: "investigate", title: (checks(shortlist[0].match).length ? "Check the details for " : "Start with ") + first.title + ".",
    detail: (first.isFictional ? "Fictional listing · " : "") + company(first.companyId) + ", fit " + first.fit + " out of 100. " + first.reason + "." +
      checks(shortlist[0].match).map(note => " " + note + ".").join("") +
      (first.missing.length ? " It also asks for " + skillLabel(first.missing[0]) + "." : ""),
    href: first.href + "?back=/agent", label: "Investigate role",
  });
  const question = questions[0];
  if (question) moves.push({
    kind: "clarify", title: "Ask before you apply.",
    detail: roleName(question.job) + (question.insufficientDetail ? "." : " is your closest offer, fit " + question.fit + " out of 100.") +
      (question.met.length ? " You show " + question.met.slice(0, 3).map(m => skillLabel(m.skill)).join(", ") + "." : "") + " " + checks(question).join(". ") + ".",
    href: "/opportunities/" + encodeURIComponent(question.job.id) + "?back=/agent", label: "Read the condition",
  });
  const saved = active.find(a => a.stage === "saved" && a.role)?.role;
  if (saved) moves.push({ kind: "saved", title: "Revisit a saved role.", detail: roleName(saved), href: saved.href + "?back=/agent", label: "Review role" });
  if (plan[0]) moves.push({
    kind: "practice", title: "Practise " + skillLabel(plan[0].skill) + ".", detail: plan[0].steps[0], href: "/plan", label: "Open action plan",
  });
  moves.push({
    kind: "search", title: "Review your search.",
    detail: moves.length ? "Change your role, your cities or the type of work you want." : "No unseen matches to recommend right now. Review your preferences or browse all available roles.",
    href: "/paths", label: "Review preferences",
  });
  return { action: moves[0], moves, shortlist, questions, active, due };
}
