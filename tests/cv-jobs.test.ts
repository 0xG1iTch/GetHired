import { expect, test } from "vitest";
import type { Company } from "@/lib/contracts";
import { jobsIn } from "@/lib/cv-jobs";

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
