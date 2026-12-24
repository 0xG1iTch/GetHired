// The career map: every role has a clear description, every line is a real link, and no score says "finished".
import { expect, test, vi } from "vitest";
import { evidence as demoEvidence, matches, projects, viewer } from "@/fixtures/demo";
import type { Evidence, Job } from "@/lib/contracts";
import { MAX_FIT } from "@/lib/fit";
import { roleById, roleLinks, roleOfOffer, roles, rolesNamed } from "@/lib/roles";
import { knownSkills, proofText, searchSkills, skillGroups, skillLabel, skillsIn, skillsShownBy, toSkill } from "@/lib/skills";
import { requireIdentitySession } from "@/services/identity/session";
import { choosePath } from "@/services/preferences";
import { improvements, matchJob, type Student } from "@/services/ranking";
import { places } from "@/components/paths/role-map";
import { inOrder, rankRoles, roleLink, roleScore, roleStandings, showsOf } from "@/services/roles";
vi.mock("@/services/identity/session", async (original) => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));

const row = (skill: string, projectId = "p1", status: Evidence["status"] = "confirmed"): Evidence => ({ id: `${projectId}-${skill}`, projectId, skill, status, claim: "Fictional", sourceRef: "a" });
const everything = [...knownSkills].flatMap((skill) => [row(skill, "p1"), row(skill, "p2")]);

test("every role uses known skills, says what it is in one short sentence, and has a unique name", () => {
  expect(new Set(roles.map((r) => r.id)).size).toBe(roles.length);
  for (const role of roles) {
    for (const skill of [...role.coreSkills, ...role.tasks, ...role.further]) expect(knownSkills.has(skill), `${role.id}: ${skill}`).toBe(true);
    expect(role.about.length, role.id).toBeLessThan(100);
    expect(role.tasks.length, role.id).toBeGreaterThan(0);
    expect(new Set([...role.coreSkills, ...role.further]).size, role.id).toBe(role.coreSkills.length + role.further.length);
    expect(rolesNamed(`What does a ${role.names[0]} do?`)[0]?.id, role.names[0]).toBe(role.id);
    expect(rolesNamed(role.title)[0]?.id, role.title).toBe(role.id);
    expect(places[role.id], role.id).toBeDefined();
    expect(roleOfOffer({ title: role.title, field: role.field, requiredSkills: [], tasks: [] })?.id, role.title).toBe(role.id);
  }
  expect(new Set(Object.values(places).map(String)).size).toBe(roles.length);
  const grouped = skillGroups.flatMap(([, skills]) => skills);
  expect(new Set(grouped).size).toBe(grouped.length);
  for (const skill of knownSkills) expect(grouped, skill).toContain(skill);
});

test("every line on the map joins two roles that share skills, and no role stands alone", () => {
  for (const [a, b] of roleLinks) {
    const link = roleLink(roleById(a)!, roleById(b)!, new Map());
    expect(link.keep.filter((skill) => link.add.includes(skill)), `${a} to ${b}: both used and still to add`).toEqual([]);
    expect(link.keep.length, `${a} - ${b}`).toBeGreaterThanOrEqual(2);
  }
  for (const role of roles) expect(roleLinks.flat(), role.id).toContain(role.id);
});

test("a student who shows everything still isn't at 100, and one who shows nothing gets a first step", () => {
  const full = showsOf(everything);
  for (const role of roles) expect(roleScore(role, full), role.id).toBe(95);
  const [first] = roleStandings([], []);
  expect(first.score).toBe(0);
  expect(first.next[0].score).toBeGreaterThan(0);
  expect(first.shown).toEqual([]);
});

test("the ranking follows the student: proof, a second project, and only what they confirmed", () => {
  const web = roleStandings([row("typescript"), row("react"), row("css"), row("docker", "p1", "proposed")], [{ id: "p1", name: "Shop" }]);
  expect(web[0]).toMatchObject({ id: "frontend", shown: expect.arrayContaining([{ skill: "react", projects: ["Shop"] }]) });
  expect(web[0].next[0]).toMatchObject({ skill: "accessibility", again: false });
  expect(web.flatMap((r) => r.shown.map((s) => s.skill))).not.toContain("docker");
  const systems = rankRoles(showsOf([row("c"), row("memory-management"), row("concurrency")]));
  expect(systems[0].role.id).toBe("systems");
  const one = roleScore(roleById("systems")!, showsOf([row("c")])), two = roleScore(roleById("systems")!, showsOf([row("c"), row("c", "p2")]));
  expect(two).toBeGreaterThan(one);
});

test("a precise tool shows the general skill behind it, never the other way round", () => {
  expect(skillsShownBy("nextjs")).toContain("react");
  expect(skillsShownBy("react")).toEqual(["react", "javascript"]); // never Next.js
  expect(skillsShownBy("rest-api")).toContain("api-endpoints"); // a REST API is a set of endpoints
  expect(skillsShownBy("api-endpoints")).toEqual(["api-endpoints"]);
  const job = { ...matches[0].job, requiredSkills: ["react"], tasks: [] } as Job;
  const student = (skill: string): Student => ({ path: null, evidence: [row(skill)], preferences: { engagement: job.engagement, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null } });
  const placement = { visible: false as const, companyId: job.companyId, field: job.field };
  expect(matchJob(job, student("nextjs"), placement, "2026-12-23")?.missing).toEqual([]);
  expect(matchJob(job, student("css"), placement, "2026-12-23")?.missing).toEqual(["react"]);
});

test("a perfect match with a listing shows 95 at most, and a missing skill says what it would bring", () => {
  const job = { ...matches[0].job, requiredSkills: ["http", "sql"], tasks: [] } as Job;
  const student = (skills: string[]): Student => ({ path: null, evidence: skills.map((s) => row(s)), preferences: { engagement: job.engagement, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null } });
  const placement = { visible: false as const, companyId: job.companyId, field: job.field };
  const best = matchJob(job, student(["http", "sql"]), placement, "2026-12-23")!;
  expect(best.fit).toBe(MAX_FIT);
  expect(improvements(best, student(["http", "sql"]))).toEqual([]);
  const half = matchJob(job, student(["http"]), placement, "2026-12-23")!;
  expect(improvements(half, student(["http"]))).toEqual([{ skill: "sql", fit: MAX_FIT }]);
});

test("offers find their role by title in English and French, then by their skills", () => {
  const role = (title: string, skills: string[] = [], field: Job["field"] = "backend") => roleOfOffer({ title, field, requiredSkills: skills, tasks: [] })?.id;
  expect(role("Stage PFE - Développeur Full Stack Java/Angular")).toBe("fullstack");
  expect(role("Ingénieur DevOps Cloud")).toBe("devops");
  expect(role("Stagiaire Data Engineer")).toBe("data-engineer");
  expect(role("Ingénieur logiciel embarqué")).toBe("embedded");
  expect(role("PFE intern", ["sql", "rest-api"])).toBe("backend");
  expect(role("PFE intern", ["sql"])).toBeUndefined();
});

test("a typed skill finds its known name, a new one is kept, and noise is refused", () => {
  for (const [typed, slug] of [["C++", "cpp"], ["c#", "dotnet"], ["Node.js", "nodejs"], ["PostgreSQL", "sql"], ["K8s", "kubernetes"], ["Réseaux", "networking"], ["rest api", "rest-api"], ["CI/CD", "ci-cd"], ["Blender 3D", "blender-3d"]]) expect(toSkill(typed), typed).toBe(slug);
  for (const noise of ["", " ", "!!", "42", "x".repeat(60)]) expect(toSkill(noise), noise).toBeNull();
  expect(searchSkills("dock")[0]).toBe("docker");
  expect(searchSkills("postgres")).toContain("sql");
  for (const skill of knownSkills) expect(toSkill(skillLabel(skill)), skill).toBe(skill);
});

test("a pasted text gives its skills in order, in French too, without everyday words", () => {
  expect(skillsIn("Vous maîtrisez Python, les bases de données PostgreSQL et Docker. Des notions de réseaux et d'intégration continue sont un plus.")).toEqual(["python", "database-queries", "sql", "docker", "networking", "ci-cd"]);
  expect(skillsIn("Tools: Go, Rust and Excel. We use C/C++ and .NET.")).toEqual(expect.arrayContaining(["go", "rust", "excel", "c", "cpp", "dotnet"]));
  expect(skillsIn("Excel at your work. We go fast and rest often in spring. Salaire net motivant, express delivery.")).toEqual([]);
});

test("the names employers here use are known in French and in English", () => {
  expect(skillsIn("Vous paramétrez Dynamics 365 et la Power Platform, et vous maintenez des programmes COBOL. Projets télécoms et SuccessFactors.")).toEqual(["dynamics-365", "power-platform", "cobol", "telecom", "sap"]);
  expect(skillsIn("You build Power Apps on Microsoft Dynamics, move COBOL jobs to S/4HANA and test 5G equipment.")).toEqual(["power-platform", "dynamics-365", "cobol", "sap", "telecom"]);
  expect(skillsIn("Environnements Windows et Office 365, Active Directory, SCCM, tickets dans GLPI et Jira. Tests fonctionnels, tests manuels et automatisés.")).toEqual(["windows", "microsoft-365", "active-directory", "device-management", "glpi", "jira", "functional-testing", "test-automation"]);
  expect(skillsIn("Manage Windows 11 laptops with Intune, Microsoft 365 and Active Directory. Write functional tests and test plans.")).toEqual(["windows", "device-management", "microsoft-365", "active-directory", "functional-testing", "testing"]);
  expect(skillsIn("Windows Server only.")).toEqual(["windows-server"]);
  expect(skillsIn("We open new windows of time to test the market.")).toEqual([]);
});

test("any role on the map can be chosen, only that field changes, and an invented one is refused before any write", async () => {
  const upsert = vi.fn(async () => ({ error: null }));
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { from: () => ({ upsert }) } } as never);
  await expect(choosePath(viewer, "invented")).rejects.toMatchObject({ code: "invalid" });
  expect(upsert).not.toHaveBeenCalled();
  await choosePath(viewer, "data-engineer");
  expect(upsert).toHaveBeenCalledWith({ user_id: viewer.userId, active_path_id: "data-engineer" }, { onConflict: "user_id", defaultToNull: false });
});

test("demo evidence still points to backend first, with its projects as proof", () => {
  const [top] = roleStandings(demoEvidence, projects);
  expect(top.id).toBe("backend");
  expect(top.shown.every((s) => s.projects.length > 0)).toBe(true);
});

test("skills shown by the same project share one mention, and ones without a project come last", () => {
  expect(proofText([{ skill: "Kafka", projects: [] }, { skill: "Docker", projects: ["Inception"] }, { skill: "C", projects: ["minishell"] }, { skill: "SQL", projects: ["Inception"] }, { skill: "Git", projects: [] }]))
    .toBe("Docker, SQL (Inception), C (minishell), Kafka and 1 more");
  expect(proofText([{ skill: "C", projects: ["Libft", "ft_printf", "minishell"] }])).toBe("C (Libft, ft_printf and 1 more)");
});
test("every page starts with the same next skill: the student's plan, then the points, then what offers ask for", () => {
  const step = (skill: string, score: number) => ({ skill, score, again: false }), steps = [step("java", 40), step("sql", 40), step("docker", 30)];
  const order = (first: string[], asked: { skill: string; offers: number }[] = []) => inOrder(steps, first, asked).map((s) => s.skill);
  expect(order([])).toEqual(["java", "sql", "docker"]);
  expect(order([], [{ skill: "sql", offers: 9 }])).toEqual(["sql", "java", "docker"]);
  expect(order(["docker", "react"])).toEqual(["docker", "java", "sql"]);
});

test("on the map, no line runs behind a role it doesn't join", () => {
  for (const [a, b] of roleLinks) {
    const [ax, ay] = places[a], [bx, by] = places[b];
    for (const [id, [x, y]] of Object.entries(places)) {
      if (id === a || id === b) continue;
      // Walk the line and look for a point inside the box: 0.44 of a column wide on each side, 0.25 of a row high.
      const hit = Array.from({ length: 101 }, (_, i) => i / 100).some((t) => Math.abs(ax + (bx - ax) * t - x) < 0.44 && Math.abs(ay + (by - ay) * t - y) < 0.25);
      expect(hit, `${a} to ${b} runs behind ${id}`).toBe(false);
    }
  }
});
