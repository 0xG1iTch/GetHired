// M3: projects suggest their own skills, and the same work from 42 and GitHub is one project (ARCH-34, ARCH-45).
import { expect, test } from "vitest";
import type { Evidence } from "@/lib/contracts";
import { getAllowedSkillList } from "@/services/evidence";
import { cursusHints, groupProjects, projectCards, projectKey, repositoryHints, type ProjectRow } from "@/services/project-skills";
import { knownSkills } from "@/lib/skills";
import { filesToRead } from "@/sources/github";

const row = (id: string, source: ProjectRow["source"], name: string, same_as: string | null = null): ProjectRow => ({ id, source, name, url: null, same_as });
const item = (projectId: string, skill: string, status: Evidence["status"]): Evidence => ({ id: projectId + skill, projectId, skill, status, claim: "Fictional", sourceRef: "a" });
const all42 = ["Libft", "ft_printf", "get_next_line", "Born2beroot", "push_swap", "minitalk", "pipex", "so_long", "fract-ol", "FdF", "Philosophers", "minishell",
  "NetPractice", "cub3d", "miniRT", "CPP Module 07", "Inception", "ft_irc", "webserv", "ft_transcendence"];

test("the usual repository names match their 42 project", () => {
  for (const [repo, project] of [["transcendence", "ft_transcendence"], ["42-Transcendence", "ft_transcendence"], ["trans", "ft_transcendence"], ["philo", "Philosophers"],
    ["minishell42", "minishell"], ["cub3D", "cub3d"], ["gnl", "get_next_line"], ["cpp-modules", "CPP Module 04"], ["fractol", "fract-ol"]]) expect(projectKey(repo)).toBe(projectKey(project));
  expect(projectKey("portfolio")).not.toBe(projectKey("Philosophers"));
  expect(projectKey("ftp")).toBe("ftp");
});

test("every 42 project we know suggests at least one skill, all from the supported list", () => {
  const allowed = new Set(getAllowedSkillList());
  for (const name of all42) {
    const { sure, maybe } = cursusHints([row("a", "42", name)]);
    expect(sure.length, name).toBeGreaterThan(0);
    for (const skill of [...sure, ...maybe]) expect(allowed.has(skill), `${name}: ${skill}`).toBe(true);
    expect(new Set([...sure, ...maybe]).size).toBe(sure.length + maybe.length);
  }
  expect(cursusHints([row("a", "42", "Exam Rank 02")]).sure).toEqual([]);
  expect(cursusHints([row("a", "github", "minishell")]).sure).toEqual([]); // a repository's name proves nothing
});

test("files show several skills, and installed or unrelated files show none", () => {
  const allowed = new Set(getAllowedSkillList());
  const paths = ["package.json", "api/src/app.ts", "api/schema.prisma", "web/app.css", "docker-compose.yml", ".github/workflows/ci.yml", "api/auth.test.ts", "node_modules/x/main.c", "types/a.d.ts"];
  const hints = repositoryHints(paths, { "package.json": JSON.stringify({ dependencies: { react: "19", fastify: "5", bcrypt: "6" }, devDependencies: { "@playwright/test": "1" } }) });
  const skills = hints.map(h => h.skill);
  expect(skills).toEqual(expect.arrayContaining(["typescript", "sql", "css", "docker", "ci-cd", "testing", "react", "http", "rest-api", "auth", "ui-testing"]));
  expect(skills).not.toContain("c");
  expect(new Set(skills).size).toBe(skills.length);
  for (const hint of hints) { expect(allowed.has(hint.skill)).toBe(true); expect(paths).toContain(hint.sourceFile); }
  expect(repositoryHints(["package.json"], { "package.json": "{ broken" })).toEqual([]);
  expect(repositoryHints(["types/a.d.ts"], {})).toEqual([]);
});

test("Python, Java, PHP and mobile projects get suggestions too, not only TypeScript", () => {
  const skills = (path: string, text: string, more: string[] = []) => repositoryHints([path, ...more], { [path]: text }).map(h => h.skill);
  expect(skills("requirements.txt", "django==5.0\npandas\nscikit-learn", ["app/main.py"])).toEqual(expect.arrayContaining(["python", "data-analysis", "machine-learning"]));
  expect(skills("pom.xml", "<artifactId>spring-boot-starter-web</artifactId>", ["src/main/java/App.java"])).toEqual(expect.arrayContaining(["java", "spring"]));
  expect(skills("package.json", JSON.stringify({ dependencies: { "@angular/core": "20" } }))).toContain("angular");
  for (const skill of skills("requirements.txt", "django", ["a.py", "b.kt", "c.go", "d.rs", "e.php", "f.cs", "g.dart"])) expect(knownSkills.has(skill)).toBe(true);
});

test("the files read first explain the project, not its dependencies", () => {
  expect(filesToRead(["node_modules/a/package.json", "src/util.ts", "src/server.ts", "README.md", "package.json", "logo.png"], 3)).toEqual(["package.json", "README.md", "src/server.ts"]);
});

test("a linked repository and its 42 project are one card with both sources, and one project for evidence", () => {
  const rows = [row("t42", "42", "ft_transcendence"), row("repo", "github", "repa", "t42"), row("other", "github", "portfolio")];
  const cards = projectCards(rows, [item("repo", "sql", "proposed"), item("repo", "react", "confirmed"), item("t42", "docker", "rejected")]);
  expect(cards.map(card => card.name)).toEqual(["ft_transcendence", "portfolio"]);
  expect(cards[0].links.map(link => link.label)).toEqual(["42", "GitHub: repa"]);
  const state = Object.fromEntries(cards[0].chips.map(chip => [chip.skill, chip.state]));
  expect(state).toMatchObject({ sql: "suggested", react: "confirmed", docker: "rejected", http: "suggested", typescript: "optional" });
  expect(cards[0].waiting).toBe(3); // sql, http, containers: the rejected one stays rejected
  expect(groupProjects(rows).rootOf.get("repo")).toBe("t42");
});

test("one confirmation is enough, even if another file shows the same skill", () => {
  const [card] = projectCards([row("a", "manual", "Tool")], [item("a", "sql", "confirmed"), { ...item("a", "sql", "proposed"), id: "second" }]);
  expect(card.chips).toEqual([expect.objectContaining({ skill: "sql", state: "confirmed" })]);
});

test("the C++ modules are one project, and a repository whose 42 project is gone stands alone", () => {
  const { projects, rootOf } = groupProjects([row("c0", "42", "CPP Module 00"), row("c1", "42", "CPP Module 01"), row("r", "github", "cpp", "c1"), row("lost", "github", "x", "missing")]);
  expect(projects.map(p => p.name)).toEqual(["CPP modules", "x"]);
  expect(rootOf.get("r")).toBe("c0");
});
