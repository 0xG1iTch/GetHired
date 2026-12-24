// Demo students and what they shared, only at the fictional companies (UX-93, PROD-12). Every person and text is invented.
// A login has a dot because no 42 login has one, so a demo student can never be a real person. They have no account and never enter a count.
import { z } from "zod";
import { Engagement, Field, PublicStory } from "@/lib/contracts";
import { StudentProfile } from "@/lib/public-profile";

const story = (n: number, login: string | null, s: Omit<z.input<typeof PublicStory>, "id" | "revision">) => ({ login, ...PublicStory.parse({ id: `00000000-0000-4000-8000-00000000d00${n}`, revision: 1, ...s }) });
export const demoStories = [
  story(1, "sara.b", { companyId: "atlas-labs", field: "backend", engagement: "internship", year: 2026, kind: "application", applicationRoute: "Company website", stages: ["Call", "Technical interview", "Offer"],
    themes: ["SQL joins", "HTTP status codes"], assessmentFormat: "Live coding, 45 minutes", advice: "They opened my webserv repository and asked why I wrote the parser that way. Know your own code well, and practise joins on two tables." }),
  story(2, "omar.t", { companyId: "atlas-labs", field: "systems", engagement: "job", year: 2025, kind: "work", applicationRoute: "Through a former student", stages: ["Interview with the team"],
    themes: ["Threads", "Memory leaks"], assessmentFormat: null, advice: "The first month is reading code and fixing small bugs. Ask questions early: nobody expects you to know the product." }),
  story(3, "imane.r", { companyId: "cedar-tech", field: "frontend", engagement: "internship", year: 2026, kind: "application", applicationRoute: "Email with my CV", stages: ["Take-home task", "Call"],
    themes: ["React state", "Forms"], assessmentFormat: "A small page to build at home", advice: "They cared less about the design than about how I explained my choices. I wrote a short README and it helped." }),
  story(4, null, { companyId: "cedar-tech", field: "backend", engagement: "internship", year: 2025, kind: "application", applicationRoute: "Company website", stages: ["Call", "Technical interview"],
    themes: ["REST API", "SQL"], assessmentFormat: "Questions on a shared screen", advice: "I didn't get it. I couldn't explain an index, so learn that before you go." }),
  story(5, "yassine.k", { companyId: "north-stack", field: "devops", engagement: "internship", year: 2026, kind: "work", applicationRoute: "School event", stages: ["Talk at the stand", "Interview"],
    themes: ["Docker networks", "Linux permissions"], assessmentFormat: null, advice: "Inception was enough to start. In week two I was already writing the backup script." }),
];

export const isDemoStory = (id: string) => demoStories.some((s) => s.id === id);

const student = (login: string, about: string, field: z.infer<typeof Field>, engagement: z.infer<typeof Engagement>, skills: string[], at: string, path: string | null = null) => ({ field, engagement: Engagement.parse(engagement), at,
  profile: StudentProfile.parse({ login, open: true, about, intra: false, github: null, linkedin: null, website: null, path: path && { id: path, engagement: "job", cities: ["Casablanca"], remote: true }, skills,
    stories: demoStories.filter((s) => s.login === login).map((s) => ({ id: s.id, company: { "atlas-labs": "Atlas Labs", "cedar-tech": "Cedar Tech", "north-stack": "North Stack" }[s.companyId] })) }) });
export const demoStudents = [
  student("sara.b", "Backend student. Ask me about the interview.", "backend", "internship", ["http", "sql", "docker"], "atlas-labs", "backend"),
  student("omar.t", "Systems programmer, two years in.", "systems", "job", ["c", "linux", "git"], "atlas-labs"),
  student("imane.r", "I like small, clear interfaces.", "frontend", "internship", ["react", "typescript"], "cedar-tech", "frontend"),
  student("yassine.k", "Servers, containers and backups.", "devops", "internship", ["docker", "linux"], "north-stack"),
];

/** `by` null: the author stayed anonymous. */
export const demoQuestions: { at: string; body: string; answers: { by: string | null; body: string }[] }[] = [
  { at: "atlas-labs", body: "What does an intern do in the first month?", answers: [{ by: "sara.b", body: "You join one team and fix small bugs. My first real feature came in week three." }] },
  { at: "atlas-labs", body: "Is the technical interview in French or in English?", answers: [{ by: null, body: "Mine was in French, but the exercise was written in English." }] },
  { at: "cedar-tech", body: "Do they ask algorithm questions for the frontend internship?", answers: [{ by: "imane.r", body: "Not in mine. I built a small React page at home, then explained it on a call." }] },
  { at: "north-stack", body: "Do I need Kubernetes before I apply?", answers: [{ by: "yassine.k", body: "Docker and Linux were enough for me. They teach the rest there." }] },
];

/** Only where at least 3 fictional people worked (`demoPeople`), like the real rule (ARCH-52). */
export const demoSkills: Record<string, { hired: string[]; missed: string[]; history: { people: number; years: string[]; types: string[] } }> = { "north-stack": { hired: ["docker", "linux", "sql"], missed: ["docker"], history: { people: 12, years: ["2024", "2025", "2026"], types: ["internship", "job"] } } };
