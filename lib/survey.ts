// What 1337 students answered in our own form (14 people, 23 December 2026). The totals hold all 14.
// A story holds only someone who answered Yes to "Can we quote your answers, without your name?". It leaves out the year, the city and the campus,
// and either the company or the exact job when the person still works there: together they could show who answered. Never add an email, a 42 login or a name.
// These never count in "worked here". That number needs the student's own Count me (ARCH-49).
import type { Field } from "./contracts";

export const surveyDay = "2026-12-23";
export const surveyPeople = 14;
/** [how many said it, out of how many who answered that question] */
export const findings: readonly { said: [number, number]; text: string }[] = [
  { said: [10, 13], text: "want to know what interviews really ask, or how other students got in, before they apply." },
  { said: [7, 10], text: "who worked or applied somewhere say nobody asked about a diploma." },
  { said: [6, 9], text: "were asked about their own projects in interviews. Web and APIs came next, with past work." },
  { said: [4, 7], text: "say what got them the yes was how they explained their work." },
  { said: [5, 10], text: "who applied never got a real answer." },
];
export const noDiploma = "In our student form, 7 of the 10 who worked or applied somewhere said nobody asked about a diploma.";
export const interviewTopics = "In our student form, interviews asked most about the student's own projects (6 of 9 people), then web and APIs (5), past work (5) and 42 projects (4).";

export type FormStory = {
  id: string; companyId: string | null; where: string; kind: "work" | "application"; field: Field | null; role: string;
  route: string; steps: string[]; asked: string[]; prepared: string[]; helped?: string[]; learned?: string[]; diploma?: string; end?: string; quote?: string; advice?: string;
};
const web = "Web and APIs", algorithms = "Algorithms and data structures", own = "Their own projects and GitHub", past = "Past work", school = "Their school projects", react = "How they would react to a situation";
const coding = "Coding sites such as LeetCode", read = "Read about the company", ai = "Practised with an AI tool", again = "Went back over their school projects", insider = "Talked to someone who works there", mock = "Practice interview with a friend";
const nobody = "Nobody asked about it", explain = "They asked, and the student had to explain their school";

export const formStories: readonly FormStory[] = [
  { id: "form-bcg-x", companyId: "bcg-bcg-x", where: "BCG X", kind: "work", field: null, role: "Software engineering internship", route: "The company's own website",
    steps: ["Recorded video or AI interview", "Online coding test", "Technical interview", "Live coding or whiteboard"], asked: [algorithms, web, "Object-oriented programming", "Git and teamwork", "Why this company", react],
    prepared: [coding, mock, read, insider, ai], helped: ["The technical test", "How they explained their work"], learned: ["Git and code review in a team", "Cloud and CI/CD", "Reading a big old codebase", "Talking to clients or managers", "Professional English"],
    diploma: nobody, end: "The answer took 1 to 3 months. They had a mentor and a friendly team.", quote: "you need to always look for feedback and see what do they think of you" },
  { id: "form-ostorlab", companyId: "ostorlab", where: "Ostorlab", kind: "application", field: null, role: "Software engineering internship (PFE)", route: "A LinkedIn offer",
    steps: ["Online coding test", "Take-home project", "Technical interview", "Live coding or whiteboard", "Presentation of their projects", "Talk with a manager or founder"],
    asked: [school, own, past, algorithms, web, "Object-oriented programming", "Data and AI", "Tests", "Git and teamwork", "How they use AI tools", react], prepared: [again, coding, ai],
    diploma: nobody, end: "Refused without a reason, in less than a week." },
  { id: "form-sqli-software", companyId: "sqli", where: "SQLI", kind: "application", field: null, role: "Software engineering internship (PFE)", route: "A LinkedIn offer", steps: ["Online coding test"], asked: [algorithms, web], prepared: [coding],
    diploma: nobody, end: "Refused without a reason.", quote: "more dsa, more web javascript, fundamentals of js, vanilla css, thats what they ask for in sqli test" },
  { id: "form-sqli-frontend", companyId: "sqli", where: "SQLI", kind: "application", field: "frontend", role: "Frontend internship (PFE)", route: "A LinkedIn offer", steps: ["Online coding test"],
    asked: [algorithms, web, "A framework, such as React, Spring or Laravel"], prepared: [coding, read, ai], diploma: nobody, end: "No answer." },
  { id: "form-research-lab", companyId: null, where: "A school or research lab", kind: "work", field: null, role: "Research engineer, an internship then a fixed-term contract", route: "Referred by a student or alumni of their school",
    steps: ["Call with HR", "Live coding or whiteboard", "Talk with a manager or founder"], asked: [own, past, web, "A framework, such as React, Spring or Laravel", "Why this company", react], prepared: [again, coding, mock, read, insider],
    helped: ["Their own projects and GitHub", "The technical test", "How they explained their work"], learned: ["A web framework", "SQL and databases", "Tests", "Cloud and CI/CD", "Reading a big old codebase", "Professional English"],
    diploma: explain, end: "The answer took more than 3 months. They had to learn a new stack alone.", quote: "have hope" },
  // They named the company and agreed to be quoted without their name. They still work there, so the exact job stays out.
  { id: "form-leoni", companyId: "leoni", where: "Leoni", kind: "work", field: null, role: "IT job", route: "The company's own website",
    steps: ["Technical interview", "Presentation of their projects"], asked: [school, own, past, "Linux and networks", "Docker, CI/CD and cloud"], prepared: [read, "Went back over network and system concepts"],
    helped: ["Their own projects and GitHub", "The technical test", "How fast they learn"], learned: ["Cloud and CI/CD", "Office habits and communication"], diploma: explain, end: "The answer took 3 to 4 weeks.",
    quote: "Focus on how u will sell ur experience and projects in a way that they see u are the best fit among all candidates" },
  { id: "form-freelance-ai", companyId: null, where: "Freelance clients", kind: "work", field: "data-ai", role: "AI agents freelance mission", route: "A freelance platform", steps: ["Interview with the client", "Sales call"],
    asked: [past, "How they use AI tools", "How they would solve the client's problem"], prepared: [read, ai], helped: ["How they explained their work", "Past work", "Free at the right time"], learned: ["Talking to clients", "Sales and negotiation"],
    diploma: nobody, end: "The answer took less than a week.", quote: "Sale yourself, not your tech stack" },
  { id: "form-oracle", companyId: "oracle", where: "Oracle", kind: "application", field: "backend", role: "Backend internship (PFE)", route: "A LinkedIn offer", steps: ["Call with HR"], asked: [school, own, past], prepared: [again, coding],
    diploma: nobody, end: "No answer after more than 3 months." },
  { id: "form-sanlam", companyId: "sanlam", where: "Sanlam", kind: "work", field: null, role: "Short IT internship", route: "Went there with a CV", steps: ["No interview"], asked: [past, "French", "English"], prepared: ["Videos or courses"],
    helped: ["Free at the right time"], learned: ["Office habits and communication"], end: "The answer took less than a week. They had a mentor and a friendly team.", quote: "sbro rah internship dyalkkayna khask ghir tl9aha" },
  { id: "form-add", companyId: "agence-de-developpement-du-digital-add", where: "Agence de Développement du Digital (ADD)", kind: "application", field: "devops", role: "Short DevOps internship", route: "Applied without an open offer",
    steps: ["Only sent the application"], asked: [], prepared: [again, ai], diploma: nobody, end: "No answer." },
  { id: "form-unnamed-it", companyId: null, where: "A company they prefer not to name", kind: "application", field: null, role: "IT job, permanent contract", route: "Wrote to them directly", steps: ["Only sent the application"], asked: [],
    prepared: [coding, mock, read, insider, ai, "Built something for it"], diploma: "It was a real problem", end: "No answer." },
];
/** How the people who got in found the door, the most common first. */
export const waysIn: readonly [string, number][] = [...Map.groupBy(formStories.filter((story) => story.kind === "work"), (story) => story.route)].map(([route, all]) => [route, all.length] as [string, number]).toSorted((a, b) => b[1] - a[1]);
/** How many of the students who told us about their interview were asked about algorithms. */
export const askedAlgorithms = { said: formStories.filter((story) => story.asked.includes(algorithms)).length, of: formStories.filter((story) => story.asked.length).length };
export const formStoriesAt = (companyId: string): FormStory[] => formStories.filter((story) => story.companyId === companyId);
/** One short text per story, for the search by meaning and for the agent. The same words the reader sees. */
export const formStoryText = (s: FormStory): string => [`${s.kind === "work" ? "Worked" : "Applied"} at ${s.where}: ${s.role}.`, `How: ${s.route}.`, `Steps: ${s.steps.join(", ")}.`,
  s.asked.length && `Asked about: ${s.asked.join(", ")}.`, s.prepared.length && `Prepared: ${s.prepared.join(", ")}.`, s.helped && `What helped: ${s.helped.join(", ")}.`, s.learned && `Had to learn: ${s.learned.join(", ")}.`,
  s.diploma && `Diploma: ${s.diploma}.`, s.end, s.quote && `Their words: "${s.quote}"`].filter(Boolean).join(" ");
