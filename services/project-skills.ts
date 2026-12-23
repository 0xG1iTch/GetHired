// M3: which skills a project shows, and which projects are the same work. Pure: no database, no model, no network.
// Everything here is a suggestion. It counts only after the student confirms it (ARCH-34).
import type { Evidence, Project } from "@/lib/contracts";
import { generatedPath } from "@/lib/skills";

export type ProjectRow = Project & { same_as: string | null };
export type SkillHint = { skill: string; claim: string; sourceFile: string };

const sameName: Record<string, string> = {
  philo: "philosophers", gnl: "getnextline", trans: "transcendence", b2br: "born2beroot", webserver: "webserv", raytracer: "minirt",
};
/** "ft_transcendence", "42-Transcendence" and "trans" give the same key. */
export function projectKey(name: string): string {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^(42|1337)|(42|1337)$/g, "").replace(/^ft(?=.{3})/, "");
  if (/^(cpp|cplusplus)(modules?)?\d*$/.test(key)) return "cpp";
  return sameName[key] ?? key;
}

// What every validated version of a 42cursus project needs, and what many teams add (offered, never pre-selected).
const cursus: Record<string, { sure: string[]; maybe?: string[] }> = {
  libft: { sure: ["c", "memory-management"] },
  printf: { sure: ["c"], maybe: ["parsing"] },
  getnextline: { sure: ["c", "memory-management"] },
  born2beroot: { sure: ["linux", "monitoring"], maybe: ["networking", "automation"] },
  pushswap: { sure: ["c"], maybe: ["memory-management", "performance"] },
  minitalk: { sure: ["c", "processes"] },
  pipex: { sure: ["c", "processes"] },
  solong: { sure: ["c", "memory-management"], maybe: ["parsing"] },
  fractol: { sure: ["c"], maybe: ["performance", "memory-management"] },
  fdf: { sure: ["c"], maybe: ["parsing", "memory-management"] },
  philosophers: { sure: ["c", "concurrency"], maybe: ["memory-management", "processes"] },
  minishell: { sure: ["c", "processes", "parsing", "memory-management"] },
  netpractice: { sure: ["networking"] },
  cub3d: { sure: ["c", "parsing", "memory-management"], maybe: ["performance"] },
  minirt: { sure: ["c", "parsing", "memory-management"], maybe: ["performance"] },
  cpp: { sure: ["cpp", "memory-management"], maybe: ["parsing"] },
  inception: { sure: ["docker", "containers", "linux"], maybe: ["networking", "deployment", "sql", "automation"] },
  irc: { sure: ["cpp", "networking", "parsing"], maybe: ["memory-management", "testing"] },
  webserv: { sure: ["cpp", "http", "networking", "parsing"], maybe: ["processes", "performance", "testing"] },
  transcendence: {
    sure: ["docker", "containers", "http"],
    maybe: ["typescript", "react", "css", "ui-components", "client-state", "forms", "rest-api", "api-endpoints", "sql",
      "database-queries", "auth", "testing", "accessibility", "ci-cd", "monitoring", "deployment"],
  },
};

const fromPaths: [RegExp, string[], string][] = [
  [/\.c$/, ["c"], "C source files"],
  [/\.(cpp|cc|cxx|hpp)$/, ["cpp"], "C++ source files"],
  [/(?<!\.d)\.tsx?$/, ["typescript"], "TypeScript files"],
  [/(?<!\.config)\.(jsx?|mjs|cjs)$/, ["javascript"], "JavaScript files"],
  [/\.(py|ipynb)$/, ["python"], "Python files"],
  [/\.java$/, ["java"], "Java files"],
  [/\.kt$/, ["kotlin"], "Kotlin files"],
  [/\.php$/, ["php"], "PHP files"],
  [/\.cs$/, ["dotnet"], "C# files"],
  [/\.go$/, ["go"], "Go files"],
  [/\.rs$/, ["rust"], "Rust files"],
  [/\.dart$/, ["flutter"], "Dart files"],
  [/(^|\/)AndroidManifest\.xml$/, ["android"], "an Android app"],
  [/\.ino$|(^|\/)platformio\.ini$/, ["embedded"], "microcontroller code"],
  [/(^|\/)(k8s|kubernetes|helm)\/|(^|\/)Chart\.yaml$/, ["kubernetes"], "a Kubernetes setup"],
  [/(^|\/)\.gitignore$/, ["git"], "a Git setup"],
  [/\.(css|scss|sass)$/, ["css"], "stylesheets"],
  [/(^|\/)(dockerfile[^/]*|(docker-)?compose[^/]*\.ya?ml)$/i, ["docker", "containers"], "Docker setup"],
  [/^\.github\/workflows\/|(^|\/)(\.gitlab-ci\.yml|jenkinsfile)$/i, ["ci-cd"], "a CI pipeline"],
  [/\.sql$|(^|\/)schema\.prisma$/, ["sql"], "a database schema or queries"],
  [/[._](test|spec)\.[jt]sx?$|(^|\/)test_[^/]+\.py$|_test\.go$/, ["testing"], "automated tests"],
  [/(^|\/)(prometheus|grafana)[^/]*(\/|\.ya?ml$)/i, ["monitoring"], "a monitoring setup"],
  [/\.tf$|(^|\/)(ansible|playbook)[^/]*/i, ["automation"], "infrastructure automation"],
];
const fromPackages: [RegExp, string[]][] = [
  [/^(react|next|preact)$/, ["react", "ui-components"]],
  [/^@angular\/core$/, ["angular", "ui-components"]],
  [/^(vue|nuxt)$/, ["vue", "ui-components"]],
  [/^(express|fastify|koa|hono|@nestjs\/core)$/, ["nodejs"]],
  [/^(express|fastify|koa|hono|@nestjs\/core|fastapi|flask|django|djangorestframework|spring-boot)$/, ["http", "rest-api", "api-endpoints"]],
  [/^spring-boot$/, ["spring"]],
  [/^(scikit-learn|tensorflow|torch|keras|xgboost)$/, ["machine-learning"]],
  [/^(pandas|numpy|polars)$/, ["data-analysis"]],
  [/^(langchain|langgraph|llama-index|openai|anthropic|ai|@anthropic-ai\/sdk|@langchain\/core)$/, ["ai-agents"]],
  [/^(pg|mysql2?|typeorm|prisma|@prisma\/client|drizzle-orm|sequelize|knex|better-sqlite3|sqlite3|sqlalchemy|psycopg2?(-binary)?)$/, ["sql", "database-queries"]],
  [/^(passport|@nestjs\/(passport|jwt)|jsonwebtoken|next-auth|bcrypt(js)?|@fastify\/jwt)$/, ["auth"]],
  [/^(redux|@reduxjs\/toolkit|zustand|jotai|mobx|@tanstack\/react-query)$/, ["client-state"]],
  [/^(react-hook-form|formik)$/, ["forms"]],
  [/^(@playwright\/test|playwright|cypress|selenium|selenium-webdriver)$/, ["ui-testing", "test-automation"]],
  [/^@testing-library\/react$/, ["ui-testing"]],
  [/^(vitest|jest|mocha|pytest|junit)$/, ["testing"]],
];

function packages(path: string, text: string): string[] {
  if (/(^|\/)package\.json$/.test(path)) {
    try {
      const json = JSON.parse(text) as Record<string, unknown>;
      return [json.dependencies, json.devDependencies].flatMap((d) => (d && typeof d === "object" ? Object.keys(d) : []));
    } catch { return []; }
  }
  if (/(^|\/)requirements[^/]*\.txt$/.test(path)) return text.split("\n").map((line) => line.trim().toLowerCase().split(/[=<>~![ ;]/)[0]);
  if (/(^|\/)pyproject\.toml$/.test(path)) return [...text.toLowerCase().matchAll(/^\s*"?([a-z][a-z0-9_.-]*)/gm)].map((match) => match[1]);
  if (/(^|\/)(pom\.xml|build\.gradle(\.kts)?)$/.test(path)) return [...new Set(text.match(/spring-boot|junit/g))];
  return [];
}

/** What the files themselves show, without AI. One hint per skill, each with the real file that shows it. */
export function repositoryHints(paths: readonly string[], texts: Readonly<Record<string, string>>): SkillHint[] {
  const found = new Map<string, SkillHint>();
  const add = (skills: string[], claim: string, sourceFile: string) => {
    for (const skill of skills) if (!found.has(skill)) found.set(skill, { skill, claim, sourceFile });
  };
  const own = paths.filter((path) => !generatedPath.test(path));
  for (const [pattern, skills, what] of fromPaths) {
    const file = own.find((path) => pattern.test(path));
    if (file) add(skills, `The repository has ${what}.`, file);
  }
  for (const [path, text] of Object.entries(texts)) {
    if (generatedPath.test(path)) continue;
    for (const name of packages(path, text)) for (const [pattern, skills] of fromPackages) if (pattern.test(name)) add(skills, `The project uses ${name}.`, path);
  }
  return [...found.values()];
}

/** One entry per piece of work: a linked repository joins its 42 project, and the ten C++ modules are one. */
export function groupProjects(rows: readonly ProjectRow[]): { projects: Project[]; rootOf: Map<string, string> } {
  const ids = new Set(rows.map((row) => row.id));
  const cpp = rows.filter((row) => row.source === "42" && projectKey(row.name) === "cpp");
  const root = (row: ProjectRow) => {
    if (row.same_as && ids.has(row.same_as)) return cpp.some((c) => c.id === row.same_as) ? cpp[0].id : row.same_as;
    return cpp.includes(row) ? cpp[0].id : row.id;
  };
  const rootOf = new Map(rows.map((row) => [row.id, root(row)]));
  return {
    rootOf,
    projects: rows.filter((row) => rootOf.get(row.id) === row.id)
      .map(({ id, source, name, url }) => ({ id, source, url, name: cpp.length > 1 && id === cpp[0].id ? "CPP modules" : name })),
  };
}

export type SkillChip = { skill: string; state: "confirmed" | "suggested" | "optional" | "rejected"; why: string };
export type ProjectCard = { id: string; name: string; links: { id: string; label: string; url: string | null; removable: boolean }[]; chips: SkillChip[]; waiting: number };

/** The Projects & skills screen: each project once, with what is confirmed, suggested, and commonly added. */
export function projectCards(rows: readonly ProjectRow[], evidence: readonly Evidence[]): ProjectCard[] {
  const { projects, rootOf } = groupProjects(rows);
  return projects.map((project) => {
    const members = rows.filter((row) => rootOf.get(row.id) === project.id);
    const chips = new Map<string, SkillChip>();
    const rank = { rejected: 0, proposed: 1, confirmed: 2 };
    for (const item of evidence.filter((e) => (rootOf.get(e.projectId) ?? e.projectId) === project.id).toSorted((a, b) => rank[a.status] - rank[b.status])) {
      chips.set(item.skill, { skill: item.skill, state: item.status === "proposed" ? "suggested" : item.status, why: item.claim });
    }
    const hints = cursusHints(members);
    for (const hint of hints.sure) if (!chips.has(hint)) chips.set(hint, { skill: hint, state: "suggested", why: `Part of ${project.name} at 42.` });
    for (const hint of hints.maybe) if (!chips.has(hint)) chips.set(hint, { skill: hint, state: "optional", why: `Many teams use it in ${project.name}.` });
    return {
      id: project.id, name: project.name, chips: [...chips.values()],
      links: members.filter((row, i) => members.findIndex((other) => other.source === row.source) === i || row.source === "github")
        .map((row) => ({ id: row.id, removable: row.source !== "42", label: row.source === "42" ? "42" : row.source === "github" ? `GitHub: ${row.name}` : "Added by you", url: row.url })),
      waiting: [...chips.values()].filter((chip) => chip.state === "suggested").length,
    };
  });
}

/** Skills a validated 42 project shows. Empty for exams, unknown projects and other sources. */
export function cursusHints(rows: readonly Pick<Project, "source" | "name">[]): { sure: string[]; maybe: string[] } {
  const known = rows.filter((row) => row.source === "42").map((row) => cursus[projectKey(row.name)]).find(Boolean);
  return { sure: known?.sure ?? [], maybe: known?.maybe ?? [] };
}
