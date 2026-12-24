import { expect, test } from "vitest";
import { jobNameIn, jobNames, learnFirst, namesFor } from "@/lib/job-names";
import { roleById, rolesNamed, titleMeans } from "@/lib/roles";

test("every name is found by its own words and points at roles on the map", () => {
  for (const one of jobNames) {
    expect(jobNameIn(one.name)?.id, one.name).toBe(one.id);
    for (const id of one.mix) expect(roleById(id), `${one.id}: ${id}`).toBeDefined();
    expect(new Set(one.mix).size).toBe(one.mix.length);
  }
  expect(new Set(jobNames.map((one) => one.id)).size).toBe(jobNames.length);
});
test("real titles from our offers", () => {
  const id = (title: string) => jobNameIn(title)?.id ?? null;
  expect(id("Agentic AI - Forward Deployed Engineer")).toBe("forward-deployed");
  expect(id("AI Applied Engineer")).toBe("applied-ai");
  expect(id("Internship - System Integration & AI Automation")).toBe("ai-automation");
  expect(id("PFE Internship – AI-Powered Quality & Compliance Automation Platform")).toBe("ai-automation");
  expect(id("Stagiaire PFE Intelligence Artificielle & Automatisation des Processus RH")).toBe("ai-automation");
  expect(id("Automation-Driven IP Networking - Internship Morocco PFE")).toBe("net-automation");
  expect(id("AI Driven Networks - PFE Internship Morocco")).toBe("net-automation");
  expect(id("Data & AI Stagiaire PFE")).toBe("data-ai");
  expect(id("Software Engineer.NET – Cloud & Microservices")).toBe("cloud-native");
  expect(id("Azure Backend Engineer")).toBe("cloud-native");
  expect(id("Consultant Technico-Fonctionnel Salesforce CPQ")).toBe("technico-functional");
  expect(id("Stagiaires PFE – Software Engineer")).toBe("software-engineer");
  expect(id("Software Engineer AI")).toBe("ai-software");
  expect(id("Développeur Python IA")).toBe("ai-software");
  // A plain title needs no decoding, and one we can't read stays unread.
  for (const title of ["Backend intern", "Data Engineer DBT SQL", "Embedded Subsystem Designer", "Stage de fin d'études 2027", "Technicien Helpdesk Hispanophone"]) expect(id(title), title).toBeNull();
  expect(titleMeans("Backend intern").roles.map((role) => role.id)).toEqual(["backend"]);
  expect(titleMeans("Stage de fin d'études 2027").roles).toEqual([]);
});
test("a question about a fancy name reaches its roles, and two roles together find their names", () => {
  expect(rolesNamed("What does an MLOps engineer do?").map((role) => role.id)).toEqual(["ml-engineer", "devops"]);
  expect(rolesNamed("Find me software engineer internships")).toEqual([]);
  expect(namesFor(["devops", "ml-engineer"]).map((one) => one.id)).toEqual(["mlops"]);
});
test("skills both roles miss come first, then one from each side", () => {
  const next = (...skills: string[]) => ({ next: [...skills.map((skill) => ({ skill, again: false })), { skill: "git", again: true }] });
  expect(learnFirst([next("sql", "docker", "http"), next("python", "docker")], 4)).toEqual([{ skill: "docker", both: true }, { skill: "sql", both: false }, { skill: "python", both: false }, { skill: "http", both: false }]);
  expect(learnFirst([next("sql")]).map((one) => one.skill)).toEqual(["sql"]);
});
