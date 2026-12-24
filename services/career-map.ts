// Owner: Aymane. The career map for one student, for the pages and for the agent.
import type { Viewer } from "@/lib/contracts";
import { jobNameIn } from "@/lib/job-names";
import { roleById, rolesNamed } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { evidence } from "./evidence";
import { identity } from "./identity";
import { getPreferences } from "./preferences";
import { roleStandings, type RoleStanding } from "./roles";

export async function careerMap(viewer: Viewer) {
  const [rows, projects, choice] = await Promise.all([evidence.listEvidence(viewer), identity.listProjects(viewer), getPreferences(viewer)]);
  return { rows, projects, choice, standings: roleStandings(rows, projects) };
}

const labels = (skills: readonly string[]) => skills.map(skillLabel);
/** `full`: the student asked about this role, so the answer also needs what the work is and where it leads. */
function described(s: RoleStanding, chosen: string | null, full: boolean) {
  return {
    id: s.id, title: s.title, about: s.about, score: Math.round(s.score), isTheirPath: s.id === chosen,
    shown: s.shown.slice(0, full ? 12 : 4).map(({ skill, projects }) => ({ skill: skillLabel(skill), projects: projects.slice(0, 2) })),
    addNext: s.next.slice(0, full ? 4 : 2).map(({ skill, score, again }) => ({ skill: skillLabel(skill), scoreAfter: Math.round(score), secondProject: again })),
    ...(full && { normalDay: s.day, mainSkills: labels(s.coreSkills), alsoUseful: labels(s.further),
      closeRoles: s.links.map((link) => ({ title: link.title, score: Math.round(link.score), sharedSkills: labels(link.keep), alreadyShown: labels(link.have), toAdd: labels(link.add) })) }),
  };
}
export type ModelRole = ReturnType<typeof described>;

/** What the agent may read: the catalogue, and this student's own confirmed skills. No offers, goals or experiences. */
export async function modelRoles(viewer: Viewer, about = "") {
  const { standings, choice } = await careerMap(viewer);
  const asked = rolesNamed(about).slice(0, 3).map((role) => role.id);
  const picked = asked.map((id) => standings.find((standing) => standing.id === id)!);
  const name = picked.length ? jobNameIn(about) : null; // "MLOps engineer": say what it means before the roles behind it (UX-74)
  return { chosenPath: roleById(choice.pathId)?.title ?? null, jobTitle: name && { name: name.name, means: name.says, roles: name.mix.map((id) => roleById(id)!.title) },
    note: "Scores are out of 100 and say how close the student's confirmed skills are to the role. Nobody reaches 100: the last points come from doing the job.",
    roles: (picked.length ? picked : standings).map((standing) => described(standing, choice.pathId, picked.length > 0)) };
}
