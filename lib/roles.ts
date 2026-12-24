// The career role catalogue (fixtures/paths.json): what each role is, what it needs, and which roles are close to it.
// Plain data and text matching, safe in the browser. Scores come from services/roles.ts (CON-06).
import { z } from "zod";
import raw from "@/fixtures/paths.json";
import { CareerPath, Slug, type Job } from "./contracts";
import { jobNameIn, type JobName } from "./job-names";

const Role = CareerPath.extend({ about: z.string(), day: z.string(), further: z.array(Slug).min(3), names: z.array(z.string()).min(1), titles: z.string() });
export type Role = z.infer<typeof Role>;
export const roles: readonly Role[] = z.array(Role).parse(raw);
export const roleById = (id: string | null | undefined) => roles.find((role) => role.id === id);

/** The lines on the map. tests/roles.test.ts fails if two linked roles share no skill, so no line is decoration. */
export const roleLinks: readonly (readonly [string, string])[] = [
  ["embedded", "systems"], ["embedded", "validation"], ["validation", "qa"], ["systems", "game"], ["systems", "security"], ["security", "soc-analyst"], ["security", "sysadmin"], ["security", "devops"],
  ["network", "soc-analyst"], ["network", "it-support"], ["network", "sysadmin"], ["network", "cloud"], ["it-support", "sysadmin"], ["sysadmin", "cloud"], ["sysadmin", "devops"],
  ["cloud", "devops"], ["devops", "backend"], ["devops", "data-engineer"], ["devops", "qa"], ["backend", "fullstack"], ["backend", "data-engineer"], ["backend", "ai-engineer"], ["backend", "business-apps"],
  ["low-code", "business-apps"], ["low-code", "fullstack"], ["fullstack", "frontend"], ["fullstack", "mobile"], ["fullstack", "qa"], ["frontend", "mobile"], ["frontend", "qa"],
  ["data-engineer", "data-analyst"], ["data-engineer", "ml-engineer"], ["data-analyst", "data-scientist"], ["data-scientist", "ml-engineer"], ["ml-engineer", "ai-engineer"],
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
  const direct = roles.map((role) => [role, Math.min(...role.names.map((name) => said.indexOf(plain(name))).map((at) => at < 0 ? Infinity : at))] as const)
    .filter(([, at]) => at < Infinity).sort((a, b) => a[1] - b[1]).map(([role]) => role);
  // "MLOps" or "forward deployed engineer": the roles behind the name. "Software engineer" alone says too little to answer about.
  const name = jobNameIn(text);
  return name && name.id !== "software-engineer" ? [...new Set([...name.mix.map((id) => roleById(id)!), ...direct])] : direct;
}

// A designer is no role in our catalogue, whatever else the title names ("UX Designer, passion IA").
const designer = /\b(?:ux|ui|product|graphi\w+|motion|web)(?: ?\/ ?(?:ux|ui))?[ -]?design/i;
/** The role a job title names, by the word that comes first. "Azure backend engineer" is a backend role, so cloud counts only when nothing else is named. */
export const roleOfTitle = (title: string): Role | null => designer.test(title) ? null :
  roles.map((role) => [role, title.search(new RegExp(role.titles, "i"))] as const).filter(([, at]) => at >= 0).sort(([a, i], [b, j]) => Number(a.id === "cloud") - Number(b.id === "cloud") || i - j)[0]?.[0] ?? null;
/** What a title says in simple roles: the mix behind a fancy name, else the one role it names. Explains a title, never ranks an offer. */
export function titleMeans(title: string): { name: JobName | null; roles: Role[] } {
  const name = jobNameIn(title), only = name ? null : roleOfTitle(title);
  return { name, roles: name ? name.mix.map((id) => roleById(id)!) : only ? [only] : [] };
}
/** The catalogue role an offer is for: by its title first, then by the skills it asks for. Null when neither says. */
export function roleOfOffer(job: Pick<Job, "title" | "field" | "requiredSkills" | "tasks">): Role | null {
  const byTitle = roleOfTitle(job.title);
  if (byTitle) return byTitle;
  const asked = new Set([...job.requiredSkills, ...job.tasks]);
  const shared = (role: Role) => new Set([...role.coreSkills, ...role.tasks].filter((skill) => asked.has(skill))).size;
  const [best] = roles.filter((role) => role.field === job.field).toSorted((a, b) => shared(b) - shared(a));
  return best && shared(best) >= 2 ? best : null;
}
/** The role whose own skills a listing names most. Null below three: two can be a coincidence. */
export function roleBySkills(skills: readonly string[]): Role | null {
  const shared = (role: Role) => [...role.coreSkills, ...role.tasks, ...role.further].filter((skill) => skills.includes(skill)).length;
  const [best] = roles.toSorted((a, b) => shared(b) - shared(a));
  return shared(best) >= 3 ? best : null;
}
