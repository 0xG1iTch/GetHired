// The roadmap never leaves a student with a skill and nothing to do about it.
import { expect, test } from "vitest";
import { bookFor, projectFor, projectIdeas, resourcesFor } from "@/lib/learn";
import { roleOfTitle, roles } from "@/lib/roles";
import { knownSkills } from "@/lib/skills";
import { exercise } from "@/services/exercises";

test("every skill a role asks for has a place to learn it, an exercise of its own and a project that uses it", () => {
  for (const role of roles) for (const skill of new Set([...role.coreSkills, ...role.tasks, ...role.further])) {
    expect(resourcesFor(skill).length, `${skill}: link`).toBeGreaterThan(0);
    expect(resourcesFor(skill).every(({ url }) => url.startsWith("https://")), skill).toBe(true);
    expect(exercise(skill), `${skill}: exercise`).not.toMatch(/^Build one small example/);
    expect(projectIdeas[role.id]?.some((idea) => idea.skills.includes(skill)), `${role.id}: ${skill}`).toBe(true);
  }
  expect(resourcesFor("blender-3d")).toEqual([]);
  expect(projectFor("blender-3d", "backend")).toBeNull();
  expect(bookFor("sql")?.free).toMatch(/^https/);
});

test("ideas name only skills we know, and only ones their role uses", () => {
  expect(Object.keys(projectIdeas).toSorted()).toEqual(roles.map((r) => r.id).toSorted());
  for (const role of roles) for (const idea of projectIdeas[role.id]) for (const skill of idea.skills) {
    expect(knownSkills.has(skill), skill).toBe(true);
    expect([...role.coreSkills, ...role.tasks, ...role.further], `${role.id}: ${idea.title}`).toContain(skill);
  }
});

test("the roles the market added catch their real titles, and leave the others where they were", () => {
  const cases: Record<string, string> = {
    "Automation-Driven IP Networking - Internship Morocco PFE": "network", "AI Driven Networks - PFE Internship Morocco": "network", "Stage PFE - Architecte et réseaux télécom": "network",
    "Technicien Helpdesk Hispanophone": "it-support", "Technicien Support Anglophone": "it-support", "SOC Analyste N1 – Supervision et qualification": "soc-analyst", "Security Engineer": "security",
    "Test & Validation system engineer": "validation", "SIL Test Engineer (Automotive Embedded System)": "validation", "Test Automation Engineer (Automotive Embedded Systems)": "validation", "Embedded Systems Verification Engineer Intern": "validation", "PFE Internship – Embedded Systems": "embedded",
    "QA & Test Engineer – Quality Standards Integration & Code Validation": "qa", "Internship - Web Test Automation": "qa", "Développeur Low Code": "low-code", "ServiceNow ITOM/CMDB Specialist": "low-code", "Consultant SAP EWM": "business-apps",
    "Data Scientist (Databricks / Pyspark)": "data-scientist", "Machine Learning Engineer": "ml-engineer", "Administrateur systèmes et réseaux": "sysadmin", "ERP Functional Support Engineer - Unit4": "business-apps", "Platform Engineer": "devops",
  };
  for (const [title, id] of Object.entries(cases)) expect(roleOfTitle(title)?.id, title).toBe(id);
});
