// Owner: Aymane. How close a student is to every role in the catalogue, what shows it, and what to add next.
// Pure: no database, no model, no clock. The career map, the agent, guided steps and suggestPaths all read this one ranking (ARCH-16, ARCH-35).
import type { Evidence, Field, Project } from "@/lib/contracts";
import { roleById, roleLinks, roles, type Role } from "@/lib/roles";
import { skillsShownBy } from "@/lib/skills";

/** They add up to 95. The last 5 points are what only the job itself teaches, so nobody is ever "finished". */
export const ROLE_POINTS = { core: 60, tasks: 20, further: 15 } as const;
const ENOUGH_FURTHER = 3; // any three of a role's six extra skills

/** Skill -> the projects that show it. Only confirmed evidence counts (ARCH-34). */
export type Shows = ReadonlyMap<string, ReadonlySet<string>>;
export function showsOf(evidence: readonly Evidence[]): Map<string, Set<string>> {
  const shows = new Map<string, Set<string>>();
  for (const e of evidence) if (e.status === "confirmed") for (const skill of skillsShownBy(e.skill)) shows.set(skill, (shows.get(skill) ?? new Set()).add(e.projectId));
  return shows;
}

/** Shown in one project counts three quarters, in two or more it counts in full. */
const strength = (shows: Shows, skill: string) => { const projects = shows.get(skill)?.size ?? 0; return projects === 0 ? 0 : projects === 1 ? 0.75 : 1; };
export function roleScore(role: Role, shows: Shows): number {
  const average = (skills: readonly string[]) => skills.reduce((sum, skill) => sum + strength(shows, skill), 0) / skills.length;
  const further = Math.min(ENOUGH_FURTHER, role.further.filter((skill) => shows.has(skill)).length) / ENOUGH_FURTHER;
  return Math.round((ROLE_POINTS.core * average(role.coreSkills) + ROLE_POINTS.tasks * average(role.tasks) + ROLE_POINTS.further * further) * 10) / 10;
}

const projectsBehind = (role: Role, shows: Shows) => new Set(role.coreSkills.flatMap((skill) => [...(shows.get(skill) ?? [])])).size;
/** ARCH-35: score, then a stated interest, then distinct projects behind the main skills, then the catalogue's order. */
export function rankRoles(shows: Shows, interested: readonly Field[] = []): { role: Role; score: number }[] {
  return roles.map((role) => ({ role, score: roleScore(role, shows) })).toSorted((a, b) => b.score - a.score
    || Number(interested.includes(b.role.field)) - Number(interested.includes(a.role.field)) || projectsBehind(b.role, shows) - projectsBehind(a.role, shows));
}

/** One thing that raises the score. `again`: the skill is shown once, and a second project makes it solid. */
export type RoleStep = { skill: string; score: number; again: boolean };
export type RoleLink = { id: string; title: string; score: number; keep: string[]; have: string[]; add: string[] };
export type RoleStanding = Pick<Role, "id" | "title" | "about" | "day" | "field" | "coreSkills" | "tasks" | "further"> & { score: number; shown: { skill: string; projects: string[] }[]; next: RoleStep[]; links: RoleLink[] };

const needs = (role: Role) => [...new Set([...role.coreSkills, ...role.tasks])];
const uses = (role: Role) => [...new Set([...needs(role), ...role.further])];
export const neighbours = (id: string): Role[] => roleLinks.flatMap(([a, b]) => (a === id ? [roleById(b)!] : b === id ? [roleById(a)!] : []));
/** The steps in the order we suggest them everywhere: the student's own next skills, then the points, then what more offers ask for. */
export function inOrder(steps: readonly RoleStep[], first: readonly string[] = [], asked: readonly { skill: string; offers: number }[] = []): RoleStep[] {
  const place = (skill: string) => { const at = first.indexOf(skill); return at < 0 ? first.length : at; }, demand = new Map(asked.map((a) => [a.skill, a.offers]));
  return steps.toSorted((a, b) => place(a.skill) - place(b.skill) || b.score - a.score || (demand.get(b.skill) ?? 0) - (demand.get(a.skill) ?? 0));
}
/** The same first step on every page that lists roles. */
export const startWith = (standings: readonly RoleStanding[], first: readonly string[], asked?: Parameters<typeof inOrder>[2]): RoleStanding[] => standings.map((role) => ({ ...role, next: inOrder(role.next, first, asked) }));
/** Moving from one role to a close one: what you keep using, and which of its main skills are new. */
export function roleLink(from: Role, to: Role, shows: Shows): RoleLink {
  const kept = new Set(uses(from)), fresh = to.coreSkills.filter((skill) => !needs(from).includes(skill)), add = fresh.filter((skill) => !shows.has(skill));
  return { id: to.id, title: to.title, score: roleScore(to, shows), keep: uses(to).filter((skill) => kept.has(skill) && !add.includes(skill)), have: fresh.filter((skill) => shows.has(skill)), add };
}

export function roleStandings(evidence: readonly Evidence[], projects: readonly Pick<Project, "id" | "name">[], interested: readonly Field[] = []): RoleStanding[] {
  const shows = showsOf(evidence), names = new Map(projects.map((project) => [project.id, project.name]));
  return rankRoles(shows, interested).map(({ role, score }) => {
    const next = uses(role).filter((skill) => strength(shows, skill) < 1).map((skill) => {
      const richer = new Map(shows).set(skill, new Set([...(shows.get(skill) ?? []), "next project"]));
      return { skill, score: roleScore(role, richer), again: shows.has(skill) };
    }).filter((step) => step.score > score).toSorted((a, b) => b.score - a.score); // a stable sort: main skills stay first among equals
    return {
      id: role.id, title: role.title, about: role.about, day: role.day, field: role.field, coreSkills: role.coreSkills, tasks: role.tasks, further: role.further, score, next,
      shown: uses(role).filter((skill) => shows.has(skill)).map((skill) => ({ skill, projects: [...shows.get(skill)!].flatMap((id) => names.get(id) ?? []) })),
      links: neighbours(role.id).map((to) => roleLink(role, to, shows)).toSorted((a, b) => b.score - a.score),
    };
  });
}
