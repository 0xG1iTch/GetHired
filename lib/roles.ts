// The career role catalogue (fixtures/paths.json): what each role is, what it needs, and which roles are close to it.
// Plain data and text matching, safe in the browser. Scores come from services/roles.ts (CON-06).
import { z } from "zod";
import raw from "@/fixtures/paths.json";
import { CareerPath, Slug, type Job } from "./contracts";

const Role = CareerPath.extend({ about: z.string(), day: z.string(), further: z.array(Slug).min(3), names: z.array(z.string()).min(1), titles: z.string() });
export type Role = z.infer<typeof Role>;
export const roles: readonly Role[] = z.array(Role).parse(raw);
export const roleById = (id: string | null | undefined) => roles.find((role) => role.id === id);

/** The lines on the map. tests/roles.test.ts fails if two linked roles share no skill, so no line is decoration. */
export const roleLinks: readonly (readonly [string, string])[] = [
  ["embedded", "systems"], ["systems", "game"], ["systems", "security"], ["security", "sysadmin"], ["security", "devops"], ["sysadmin", "cloud"], ["sysadmin", "devops"],
  ["cloud", "devops"], ["devops", "backend"], ["devops", "data-engineer"], ["devops", "qa"], ["backend", "fullstack"], ["backend", "data-engineer"], ["backend", "ai-engineer"], ["backend", "business-apps"],
  ["fullstack", "frontend"], ["fullstack", "mobile"], ["fullstack", "qa"], ["frontend", "mobile"], ["frontend", "qa"],
  ["data-engineer", "data-analyst"], ["data-engineer", "ml-engineer"], ["data-analyst", "ml-engineer"], ["ml-engineer", "ai-engineer"],
];

/** "a backend developer", "an AI engineer", "a DevOps engineer". */
export function aRole(title: string): string {
  const name = /^[A-Z][a-z-]+ /.test(title) ? title.charAt(0).toLowerCase() + title.slice(1) : title;
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;
}
export const askAbout = (title: string) => `What does ${aRole(title)} do, and what should I add to become one?`;

const plain = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
/** Roles a question names, in the order it names them. */
export function rolesNamed(text: string): Role[] {
  const said = plain(text);
  return roles.map((role) => [role, Math.min(...role.names.map((name) => said.indexOf(plain(name))).map((at) => at < 0 ? Infinity : at))] as const)
    .filter(([, at]) => at < Infinity).sort((a, b) => a[1] - b[1]).map(([role]) => role);
}

/** The catalogue role an offer is for: by its title first, then by the skills it asks for. Null when neither says. */
export function roleOfOffer(job: Pick<Job, "title" | "field" | "requiredSkills" | "tasks">): Role | null {
  const byTitle = roles.map((role) => [role, job.title.search(new RegExp(role.titles, "i"))] as const).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1])[0];
  if (byTitle) return byTitle[0];
  const asked = new Set([...job.requiredSkills, ...job.tasks]);
  const shared = (role: Role) => new Set([...role.coreSkills, ...role.tasks].filter((skill) => asked.has(skill))).size;
  const [best] = roles.filter((role) => role.field === job.field).toSorted((a, b) => shared(b) - shared(a));
  return best && shared(best) >= 2 ? best : null;
}
