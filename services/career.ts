// ARCH-20/26. Keep personal decisions out of provider prompts and recompute from live matches.
import { z } from "zod";
import { Decision, Goal } from "@/lib/career";
import { type Match, type Viewer } from "@/lib/contracts";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { matching } from "./matching";
import { getPreferences } from "./preferences";
import { evidence } from "./evidence";
import { exercise } from "./exercises";
import { liveFirst, nextSkills } from "./ranking";
import { careerPaths } from "./paths";
import { skillLabel, skillsShownBy } from "@/lib/skills";
import { identity } from "./identity";
import { prepareRole } from "./preparation";

const advice = {
  saved: "Review the requirements and decide whether to apply.",
  applied: "Check for a reply before sending a short follow-up.",
  interview: "Rehearse one concrete project example and a trade-off.",
  offer: "Review the terms and confirm the decision deadline.",
};
export function role(m: Match) {
  return { jobId: m.job.id, title: m.job.title, companyId: m.job.companyId, fit: m.fit,
    isFictional: m.job.isFictional, href: "/opportunities/" + encodeURIComponent(m.job.id) };
}

export function careerSummary(matches: Match[], decisions: Decision[], goal: Goal | null,
  student: Parameters<typeof nextSkills>[1], today: string) {
  const byId = new Map(matches.map(m => [m.job.id, m]));
  const history = new Map(decisions.map(d => [d.jobId, d.stage]));
  const active = liveFirst(matches).filter(m => !m.insufficientDetail &&
    !["dismissed","rejected","withdrawn","accepted"].includes(history.get(m.job.id) ?? ""));
  const confirmed = new Set(student.evidence.filter(e => e.status === "confirmed").flatMap(e => skillsShownBy(e.skill)));
  const goalMet = !!goal && confirmed.has(goal.skill);
  const targets = active.filter(m => ["saved","interview","applied"].includes(history.get(m.job.id) ?? ""));
  const wanted = new Set(targets.flatMap(m => [...m.job.requiredSkills,...m.job.tasks]));
  const usual = nextSkills(active, student), skills = [...nextSkills(targets, student, 3, active), ...usual];
  const moved = usual[0] && !wanted.has(usual[0].skill) ? usual[0].skill : undefined; // tracking an offer changed the answer, so say it
  if (goal && !goalMet) {
    const jobIds = active.filter(m => [...m.job.requiredSkills,...m.job.tasks].includes(goal.skill)).map(m => m.job.id);
    skills.unshift({ skill: goal.skill, jobIds });
  }
  const plan = [...new Map(skills.map(s => [s.skill,s])).values()].slice(0,3).map(({ skill, jobIds, onPath }, index) => ({
    skill, week: index + 1, jobIds, onPath, why: goal?.skill === skill ? "goal" as const : wanted.has(skill) ? "tracked" as const : undefined,
    before: index === 0 && wanted.has(skill) ? moved : undefined, sources: jobIds.slice(0,3).map(id => role(byId.get(id)!)),
    steps: [
      exercise(skill),
      "Test a success and a failure case. Record what changed after testing.",
      "Add the project to your profile and confirm only the work you did yourself.",
    ],
  }));
  const applications = decisions.filter(d => !["seen","dismissed"].includes(d.stage)).map(d => {
    const match = byId.get(d.jobId);
    return { ...d, role: match ? role(match) : null, due: !!d.followUp && d.followUp <= today,
      next: d.stage in advice ? advice[d.stage as keyof typeof advice] : null };
  }).sort((a,b) => (a.followUp ?? "9999").localeCompare(b.followUp ?? "9999"));
  const recommendations = active.filter(m => !history.has(m.job.id) && m.parts.path !== 0 &&
    (m.met.length || m.parts.path || (goal && m.job.requiredSkills.includes(goal.skill))))
    .map(m => ({ ...role(m), matched: m.met.map(e => e.skill), missing: m.missing,
      reason: m.met.length ? "You show " + m.met.map(e => skillLabel(e.skill)).join(", ") :
        m.parts.path ? "Matches your selected path" : "Asks for your target skill" }));
  return { goal, goalMet, path: student.path?.title ?? null, preferences: student.preferences, plan,
    recommendations, applications, dismissed: decisions.filter(d => d.stage === "dismissed").map(d => d.jobId),
    companies: [...Map.groupBy(active, m => m.job.companyId).values()].slice(0,5).map(group => role(group[0])) };
}

export async function loadCareer(viewer: Viewer, scope?: "42"|"morocco", withProjects = false) {
  const { client, user } = await requireIdentitySession(viewer);
  const [goal, history, matches, choice, rows, projects] = await Promise.all([
    client.from("career_goals").select("skill,target_day").eq("user_id",user.id).maybeSingle(),
    client.from("career_decisions").select("job_id,stage,follow_up,dismissal_reason").eq("user_id",user.id),
    matching.findOpenings(viewer, { scope }), getPreferences(viewer), evidence.listEvidence(viewer), withProjects ? identity.listProjects(viewer) : [],
  ]);
  databaseFailure(goal.error);
  databaseFailure(history.error);
  const decisions = z.array(Decision).parse(history.data?.map(d => ({
    jobId: d.job_id, stage: d.stage, followUp: d.follow_up,
  })));
  const summary = careerSummary(matches, decisions,
    goal.data ? Goal.parse({ skill: goal.data.skill, targetDay: goal.data.target_day }) : null,
    { path: careerPaths.find(p => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences },
    new Date().toISOString().slice(0,10));
  const feedback = (history.data ?? []).filter(row => row.stage === "dismissed").map(row => ({
    id: String(row.job_id), reason: String(row.dismissal_reason ?? "other"),
  }));
  return { summary, matches, decisions, feedback, choice, rows, projects, hasEvidence: rows.some(row => row.status === "confirmed") };
}

export async function readCareer(viewer: Viewer, scope?: "42"|"morocco") {
  const { summary, matches } = await loadCareer(viewer, scope);
  const interview = summary.applications.find(a => a.stage === "interview" && a.role);
  const target = matches.find(m => m.job.id === interview?.jobId);
  const practice = target ? (await prepareRole(viewer,target)).practice : null;
  return { ...summary, practice };
}
