// UX-101: one project of the student in words a recruiter understands. The model reads the project, never the CV; this file checks its words and puts them in the CV text.
import { z } from "zod";
import { type Cv, cvLength, type Entry, readCv, type Section } from "./cv";
import { cvText } from "./cv-tailor";
import { hasContact } from "./story";

const line = (max: number) => z.string().trim().min(3).max(max).refine((v) => !hasContact(v));
/** What the model returns. No limits here: some providers refuse them in a schema, so `ProjectWords` checks them after. */
export const ProjectWordsDraft = z.object({ pitch: z.string(), lines: z.array(z.string()), plain: z.array(z.object({ term: z.string(), means: z.string() })), questions: z.array(z.string()) });
export const ProjectWords = z.object({
  pitch: line(420), lines: z.array(line(320)).min(2).max(5),
  plain: z.array(z.object({ term: line(60), means: line(200) })).max(4), questions: z.array(line(200)).max(3),
});
export type ProjectWords = z.infer<typeof ProjectWords>;
export type WrittenProject = ProjectWords & { name: string; url: string | null; read: boolean };

/** A number the project never gives is an invented result, so it becomes a blank the student fills. "OAuth2" and "HTTP/2" are names, not results. */
export function onlyKnownNumbers(text: string, source: string): string {
  const known = new Set(source.match(/\d+(?:[.,]\d+)*/g));
  return text.replace(/(?<![\p{L}\d/.,_-])\d+(?:[.,]\d+)*(?![\p{L}\d])/gu, (found) => known.has(found) ? found : "[number]");
}
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const isIt = (entry: Entry, name: string) => plain(name).length > 1 && plain(entry.head[0] ?? "").includes(plain(name));
/** What the CV says about this project today, or null when it leaves it out. */
export const projectInCv = (cv: Cv, name: string): Entry | null => cv.sections.filter((one) => one.kind === "projects" || one.kind === "experience").flatMap((one) => one.entries).find((entry) => isIt(entry, name)) ?? null;

/** The CV text with these lines under the project, in place of the old ones, or with the project added last. Null when the text can't be read back the same, so nothing is ever lost. */
export function putProject(body: string, project: { name: string; url: string | null }, lines: string[]): string | null {
  const cv = readCv(body), old = projectInCv(cv, project.name);
  const added: Entry = { head: [project.url ? `${project.name} | ${project.url.replace(/^https:\/\//, "")}` : project.name], lines };
  let sections: Section[] = cv.sections.map((section) => ({ ...section, entries: section.entries.map((entry) => entry === old ? { ...entry, lines } : entry) }));
  if (!old) {
    const at = sections.findIndex((one) => one.kind === "projects");
    sections = at < 0 ? [...sections, { kind: "projects", title: "Projects", entries: [added] }] : sections.with(at, { ...sections[at], entries: [...sections[at].entries, added] });
  }
  const text = cvText({ contact: cv.contact.lines, sections }), again = readCv(text), shape = (all: Section[]) => JSON.stringify(all.map((one) => [one.kind, one.entries.map((entry) => plain([...entry.head, ...entry.lines].join("")))]));
  return text.length <= cvLength && shape(again.sections) === shape(sections) ? text : null;
}
