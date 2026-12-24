import { expect, test } from "vitest";
import type { Company } from "@/lib/contracts";
import { jobsIn, jobsToSave, lacksOnlyField } from "@/lib/cv-jobs";
import { periodText } from "@/lib/experience";

const company = (id: string, name: string, isFictional = false) => ({ id, name, aliases: [], isFictional }) as unknown as Company;
const companies = [company("cgi", "CGI"), company("oracle", "Oracle"), company("demo", "Atlas Demo", true)];
const cv = `Sara Example
sara@example.com

EXPERIENCE
Backend Intern (PFE), Oracle, Casablanca
Feb 2026 - Jul 2026
• Built a REST API in Java for 3 teams
• Wrote the Docker setup
Freelance web developer | Atlas Demo | 2025 - Present
• Made a shop in React
Développeur stagiaire chez Petite Boite - Juin 2024
• Corrigé 12 bugs
Cashier, Corner shop, 2015

PROJECTS
ft_irc
• Chat server in C++`;

test("a CV fills the experience form: company, role, year, kind of work and what they did (UX-75)", () => {
  const [pfe, freelance, stage, ...rest] = jobsIn(cv, companies, 2026);
  expect(pfe).toMatchObject({ company: "Oracle", companyId: "oracle", engagement: "internship", year: 2026, field: "backend", current: false });
  expect(pfe.text).toBe("Built a REST API in Java for 3 teams\nWrote the Docker setup");
  expect(freelance).toMatchObject({ role: "Freelance web developer", engagement: "job", year: 2025, current: true });
  expect(stage).toMatchObject({ company: "Petite Boite", companyId: null, engagement: "internship", year: 2024 });
  expect(rest, "work before 2018 and projects are not jobs to add").toEqual([]);
});

test("a fictional demo company is never matched, and a CV without jobs gives nothing", () => {
  expect(jobsIn(cv, companies, 2026).some((job) => job.companyId === "demo")).toBe(false);
  expect(jobsIn("Sara Example\nSKILLS\nC, Python", companies, 2026)).toEqual([]);
});

test("a job keeps its months, however the CV writes them, and never a month it doesn't give", () => {
  const dates = (line: string) => { const [job] = jobsIn(`Sara Example\nEXPERIENCE\nBackend Intern, Oracle\n${line}`, companies, 2026); return [job.from, job.to, job.current]; };
  expect(dates("Jun – Sep 2025")).toEqual(["2025-06-01", "2025-09-01", false]);
  expect(dates("Juin 2025 - Sept. 2025")).toEqual(["2025-06-01", "2025-09-01", false]);
  expect(dates("06/2025 - 09/2025")).toEqual(["2025-06-01", "2025-09-01", false]);
  expect(dates("Déc. 2025 - Présent")).toEqual(["2025-12-01", null, true]);
  expect(dates("2025")).toEqual([null, null, false]);
  const text = (from: string | null, to: string | null, currentlyWorking = false) => periodText({ startedOn: from, endedOn: to, currentlyWorking, year: 2025 });
  expect([text("2025-06-01", "2025-09-01"), text("2025-12-01", "2026-02-01"), text("2025-12-01", null, true), text(null, null)]).toEqual(["Jun to Sep 2025", "Dec 2025 to Feb 2026", "Dec 2025 to now", "2025"]);
});
test("uploading saves the jobs at companies we know, once, and a planned job or an unknown name waits (UX-75, PROD-03)", () => {
  const jobs = jobsIn(cv, companies, 2026), names = (...args: [string, number?]) => jobsToSave(jobs, [], ...args).map((job) => job.company);
  expect(names("2026-12-24")).toEqual(["Oracle"]);
  expect(names("2026-01-15"), "it starts in February").toEqual([]);
  expect(names("2026-12-24", 2), "its field is unknown").toEqual([]);
  expect(jobsToSave(jobs.map((job) => ({ ...job, field: job.field ?? "backend" })), [], "2026-12-24", 2).map((job) => job.company)).toEqual(["Petite Boite"]);
  expect(jobsToSave(jobs, [{ startedWork: true, companyName: "ORACLE", year: 2026 }], "2026-12-24")).toEqual([]);
});
test("the field comes from the title or their own words, and a job that says neither asks for it", () => {
  const field = (role: string, line: string) => { const [job] = jobsIn(`Sara Example\nEXPERIENCE\n${role}, Oracle\n04/2022 - 06/2022\n• ${line}`, companies, 2026); return [job.role, job.field, lacksOnlyField(job, "2026-12-24")]; };
  expect(field("Software Engineering Intern", "Delivered a full-stack web application")).toEqual(["Software Engineering Intern", "fullstack", false]);
  expect(jobsIn("Sara Example\nEXPERIENCE\nAI Software Engineer - Freelance\n• Built a pipeline", companies, 2026)[0], "freelance is no company").toMatchObject({ role: "AI Software Engineer", company: "" });
  expect(field("Digitalisation Officer", "Moved 3 teams to a new tool")).toEqual(["Digitalisation Officer", null, true]);
  expect(jobsIn("Sara Example\nEXPERIENCE\nscheduled posts.\n• Grew it to 70 users", companies, 2026), "the end of a sentence is no job").toEqual([]);
  expect(jobsIn("Sara Example\nEXPERIENCE\nPage 10, 2024", companies, 2026), "a page number is no job").toEqual([]);
});
