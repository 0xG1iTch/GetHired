// Mohamed · PROD-13/14. Derive a briefing from the same authorized snapshot as the tracker.
import type { loadCareer } from "./career";
import { liveFirst } from "./ranking";

type Snapshot = Pick<Awaited<ReturnType<typeof loadCareer>>, "summary" | "matches" | "decisions" | "hasEvidence">;
type Role = Snapshot["summary"]["recommendations"][number];

function roleName(role: Pick<Role, "title" | "isFictional" | "companyId">) {
  return (role.isFictional ? "Demo · " : "") + role.title + " at " + role.companyId.replaceAll("-", " ");
}

export function workspace({ summary, matches, decisions, hasEvidence }: Snapshot) {
  const { applications, recommendations, path, plan } = summary;
  const handled = new Set(decisions.map(d => d.jobId));
  const byId = new Map(matches.map(m => [m.job.id, m]));
  const shortlist = recommendations.slice(0, 3).flatMap(role => {
    const match = byId.get(role.jobId);
    return match ? [{ role, match }] : [];
  });
  const listed = new Set(shortlist.map(s => s.role.jobId));
  const questions = liveFirst(matches).filter(m => m.eligibility === "needs-confirmation" &&
    !handled.has(m.job.id) && !listed.has(m.job.id) && m.parts.path !== 0).slice(0, 5);
  const active = applications.filter(a => a.next).sort((a, b) =>
    (a.followUp ?? "9999").localeCompare(b.followUp ?? "9999") || a.jobId.localeCompare(b.jobId));
  const due = active.filter(a => a.due);

  function choose() {
    const interview = active.find(a => a.stage === "interview" && a.role)?.role;
    if (interview) return {
      kind: "interview", title: "Rehearse your interview.", detail: roleName(interview) +
        ". Practise one project decision and the trade-off you made.",
      href: interview.href + "?back=/agent#practice", label: "Start practice",
    };
    const reminder = due[0];
    if (reminder) return {
      kind: "follow-up", title: "Check for a reply.",
      detail: (reminder.role ? roleName(reminder.role) : "Listing unavailable") +
        " · Follow-up due " + reminder.followUp + ". Update the stage or pick another date.",
      href: "/applications#entry-" + reminder.jobId, label: "Review follow-up",
    };
    if (!hasEvidence) return {
      kind: "evidence", title: "What did you build?",
      detail: "Choose a project and confirm one skill you used yourself. I’ll use that evidence to explain your matches.",
      href: "/profile", label: "Review my projects",
    };
    if (!path) return {
      kind: "path", title: "Choose a direction.",
      detail: "Compare the paths your confirmed skills support, then choose where to focus your search.",
      href: "/paths", label: "Compare paths",
    };
    const first = shortlist[0]?.role;
    if (first) return {
      kind: "investigate", title: "Start with " + first.title + ".",
      detail: (first.isFictional ? "Fictional listing · " : "") + first.companyId.replaceAll("-", " ") +
        " · " + first.reason + "." + (first.missing.length ? " Check whether you can show " + first.missing[0] + "." : ""),
      href: first.href + "?back=/agent", label: "Investigate role",
    };
    const question = questions[0];
    if (question) return {
      kind: "clarify", title: "Check the requirements.",
      detail: (question.job.isFictional ? "Demo · " : "") + question.job.title +
        " has an eligibility condition to clarify before you apply.",
      href: "/opportunities/" + encodeURIComponent(question.job.id) + "?back=/agent", label: "Review wording",
    };
    const saved = active.find(a => a.stage === "saved" && a.role)?.role;
    if (saved) return {
      kind: "saved", title: "Revisit a saved role.", detail: roleName(saved),
      href: saved.href + "?back=/agent", label: "Review role",
    };
    if (plan[0]) return {
      kind: "practice", title: "Practise " + plan[0].skill + ".", detail: plan[0].steps[0],
      href: "/plan", label: "Open action plan",
    };
    return {
      kind: "search", title: "Review your search.",
      detail: "No unseen matches to recommend right now. Review your preferences or browse all available roles.",
      href: "/paths", label: "Review preferences",
    };
  }
  return { action: choose(), shortlist, questions, active, due };
}
