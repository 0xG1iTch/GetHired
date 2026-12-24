import { skillLabel } from "./skills";

export type Stage = { title: string; now: string; done: boolean; href: string };
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** The way through the app, from skills to a job. Every line comes from what the student saved, never from a guess (UX-06). */
export function stages(s: { skills: number; path?: string; goal?: string | null; suggested?: string; applications: number; sent: number; worked: number }): Stage[] {
  return [
    { title: "Show your skills", now: s.skills ? `Your projects show ${many(s.skills, "skill")}` : "None confirmed yet", done: s.skills > 0, href: "/settings/projects" },
    { title: "Choose a path", now: s.path ?? "Not chosen yet", done: !!s.path, href: "#all" },
    { title: "Learn what is missing", now: s.goal ? `Your goal: ${skillLabel(s.goal)}` : !s.skills ? "Starts once you confirm a skill" : s.suggested ? `We suggest ${skillLabel(s.suggested)}` : "No goal yet", done: !!s.goal, href: "#next" },
    { title: "Apply", now: s.sent ? `${many(s.sent, "application")} sent` : s.applications ? `${many(s.applications, "offer")} saved, not sent yet` : "Nothing saved yet", done: s.sent > 0, href: s.applications ? "/applications" : "#get-in" },
    { title: "Start, and write down how it went", now: s.worked ? `${many(s.worked, "place")} worked` : "It is your answer in the next interview", done: s.worked > 0, href: "/stories" },
  ];
}
