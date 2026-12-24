// Owner: Aymane. What this student should do next, worked out from what they really have. No AI:
// the chat panel, guided steps and the AI prompt all read this one list, so they never disagree (ARCH-16, ARCH-25).
import type { CareerPath, Match, Viewer } from "@/lib/contracts";
import { whyNext, type SkillReason } from "@/lib/career";
import { skillLabel } from "@/lib/skills";
import { loadCareer } from "./career";
import { listCompanies } from "./companies";
import { myCv } from "./cv";
import { skillBoard } from "./evidence";
import { sourcePolicies } from "./jobs";
import { careerPaths, suggestPathsFromEvidence } from "./paths";
import { opportunityAdvice, labels, priority } from "@/lib/opportunity-advice";
import { liveFirst, nextSkills } from "./ranking";
import { roleStandings, type RoleStanding } from "./roles";

type OfferPick = { title: string; company: string; companyId: string; href: string; fit: number };
/** `also`: more offers worth applying to, next to the first one. One application is rarely enough. */
export type NextStep = { title: string; why: string; href: string; label: string; companyId?: string; also?: OfferPick[] };
export type Standing = {
  projects: number;
  confirmed: string[];
  waiting: { name: string; skills: string[] }[]; // projects with suggested skills nobody confirmed yet
  path: string | null;
  points: { title: string; skills: string[] } | null; // the path their confirmed skills point to
  matches: Match[]; // ranked, without the roles they already tracked or skipped
  learn: ({ skill: string } & SkillReason)[];
  role?: RoleStanding; // the role they chose, or else the closest one
  company: (id: string) => string;
  cv?: boolean; // left out for the AI: it never hears about the CV
};

const names = (skills: string[]) => {
  const list = skills.slice(0, 3).map(skillLabel);
  return list.length < 2 ? list.join() : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
};

/** At most three, the one that unlocks the others first. */
export function nextSteps(s: Standing): NextStep[] {
  const steps: NextStep[] = [];
  const [first] = s.waiting;
  if (first) {
    steps.push({ title: `Check the skills we found in ${first.name}`, href: "/settings/projects", label: "Check my skills",
      why: `It suggests ${names(first.skills)}.${s.waiting.length > 1 ? ` ${s.waiting.length} projects are waiting for you.` : ""} Only skills you confirm count in your matches.` });
  } else if (!s.confirmed.length) {
    steps.push(s.projects
      ? { title: "Confirm one skill you used yourself", href: "/settings/projects", label: "Open my projects", why: "Your projects are here, but none of their skills is confirmed, so we can't match you to a role yet." }
      : { title: "Bring in your projects", href: "/settings/connections", label: "Connect my accounts", why: "Connect 42 or choose GitHub repositories. We suggest the skills each project shows, and you confirm them." });
  }
  if (s.confirmed.length && !s.path) {
    steps.push({ title: "Choose a career path", href: "/roadmap", label: "Compare paths",
      why: `${s.points ? `Your work with ${names(s.points.skills)} points to ${s.points.title}. ` : ""}Until you choose, your scores are provisional.` });
  }
  const [role, ...others] = liveFirst(s.matches).filter((m) => !m.insufficientDetail && m.parts.path !== 0 && m.met.length)
    .sort((a,b) => priority[opportunityAdvice(a).kind] - priority[opportunityAdvice(b).kind]);
  if (role) {
    steps.push({ title: `${role.job.isFictional ? "Demo listing: " : ""}${role.job.title} at ${s.company(role.job.companyId)}`,
      href: `/opportunities/${encodeURIComponent(role.job.id)}`, label: "See why it fits", companyId: role.job.companyId,
      also: others.slice(0, 3).map(({ job, fit }) => ({ title: `${job.isFictional ? "Demo listing: " : ""}${job.title}`, company: s.company(job.companyId), companyId: job.companyId, href: `/opportunities/${encodeURIComponent(job.id)}`, fit: Math.round(fit) })),
      why: `${labels[opportunityAdvice(role).kind]} · ${Math.round(role.fit)}% fit. You show ${names(role.met.map((m) => m.skill))}${role.missing.length ? `, and it also asks for ${names(role.missing)}` : ""}.` });
  }
  const [skill] = s.confirmed.length ? s.learn : [];
  const grow = s.confirmed.length ? s.role?.next.find((step) => step.skill === skill?.skill) ?? (skill ? undefined : s.role?.next[0]) : undefined;
  const closer = grow && ` It takes your ${s.role!.title} score from ${Math.round(s.role!.score)}% to ${Math.round(grow.score)}%.`;
  if (skill) {
    steps.push({ title: `Practise ${skillLabel(skill.skill)}`, href: "/roadmap#next", label: "See the exercise",
      why: `${whyNext(skill)}${closer ?? ""}` });
  } else if (grow) {
    steps.push({ title: `${grow.again ? "Use" : "Add"} ${skillLabel(grow.skill)}${grow.again ? " in a second project" : ""}`, href: `/roadmap/${s.role!.id}`, label: "See the role", why: closer!.trim() });
  }
  if (s.cv === false && s.confirmed.length) steps.push({ title: "Get your CV score", href: "/cv", label: "Check my CV", why: "You see what a recruiter's tool reads in it, which lines to write better, and a version for each offer." });
  return steps.slice(0, 3);
}

/** `forModel` leaves out roles whose source doesn't allow its facts in a prompt (SRC-10). Goals and applications never enter the text. */
export async function standing(viewer: Viewer, forModel = false) {
  const [career, cards, companies, policies, cv] = await Promise.all([loadCareer(viewer, undefined, true), skillBoard(viewer), listCompanies(viewer), sourcePolicies(viewer), forModel ? undefined : myCv(viewer).then((one) => !!one, () => undefined)]);
  const { rows, choice, projects } = career;
  const path: CareerPath | null = careerPaths.find((p) => p.id === choice.pathId) ?? null;
  const handled = new Set(career.decisions.map((d) => d.jobId));
  const allowed = new Set(policies.filter((p) => p.allow.sendToModel).map((p) => p.id));
  const matches = career.matches.filter((m) => !handled.has(m.job.id) && (!forModel || allowed.has(m.job.sourceId)));
  const byName = new Map(companies.map((c) => [c.id, c.name]));
  const confirmed = [...new Set(rows.filter((e) => e.status === "confirmed").map((e) => e.skill))];
  const standings = roleStandings(rows, projects);
  const [top] = suggestPathsFromEvidence(rows);
  const topPath = careerPaths.find((p) => p.id === top?.pathId);
  const state: Standing = {
    projects: projects.length, confirmed, path: path?.title ?? null,
    waiting: cards.filter((c) => c.waiting).map((c) => ({ name: c.name, skills: c.chips.filter((chip) => chip.state === "suggested").map((chip) => chip.skill) })),
    points: topPath && top.evidenceIds.length ? { title: topPath.title, skills: topPath.coreSkills.filter((skill) => confirmed.includes(skill)) } : null,
    matches,
    // The same first skill as the roadmap and Live offers. The AI gets its own, because goals and applications never enter its text.
    learn: forModel ? nextSkills(liveFirst(matches), { path, evidence: rows, preferences: choice.preferences }) : career.summary.plan,
    role: standings.find((role) => role.id === choice.pathId) ?? standings[0],
    company: (id) => byName.get(id) ?? "this company", cv,
  };
  return { state, steps: nextSteps(state), standings, rows, projects, preferences: choice.preferences };
}

export type StudentBrief = Awaited<ReturnType<typeof studentBrief>>;
/** What the AI knows about the student before it answers. Never pay, dates, degree, goals, applications or private experiences. */
export async function studentBrief(viewer: Viewer) {
  const { state, steps, standings, rows, projects, preferences } = await standing(viewer, true);
  const project = new Map(projects.map((p) => [p.id, p.name]));
  return {
    careerPath: state.path,
    lookingFor: preferences.engagement, cities: preferences.cities, openToRemote: preferences.remoteOk,
    confirmedSkills: Object.fromEntries(state.confirmed.map((skill) => [skillLabel(skill),
      [...new Set(rows.filter((e) => e.skill === skill && e.status === "confirmed").flatMap((e) => project.get(e.projectId) ?? []))].slice(0, 4)])),
    projectsWaitingForConfirmation: state.waiting.slice(0, 5).map((w) => ({ project: w.name, suggested: w.skills.slice(0, 6).map(skillLabel) })),
    closestRoles: state.confirmed.length ? standings.slice(0, 3).map(({ title, score, next }) => ({ title, score: Math.round(score), addNext: next.slice(0, 2).map((step) => skillLabel(step.skill)) })) : [],
    nextSteps: steps.map(({ title, why, label }) => ({ title, why, button: label })),
  };
}
