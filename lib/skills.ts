import paths from "@/fixtures/paths.json";

/** The one skill list for evidence, offers, career roles and the AI (SRC-33), grouped the way people look for a skill. */
export const skillGroups: readonly (readonly [string, readonly string[]])[] = [
  ["Languages", ["c", "cpp", "python", "java", "javascript", "typescript", "dotnet", "php", "go", "rust", "kotlin", "swift", "ruby", "bash", "r", "matlab", "cobol"]],
  ["Screens and design", ["html", "css", "tailwind", "react", "nextjs", "angular", "vue", "ui-components", "client-state", "forms", "accessibility", "ui-testing", "ui-design", "wordpress"]],
  ["Servers and APIs", ["http", "rest-api", "api-endpoints", "auth", "nodejs", "nestjs", "express", "spring", "laravel", "symfony", "django", "flask", "fastapi", "graphql", "websockets", "microservices"]],
  ["Databases", ["sql", "database-queries", "data-modeling", "mongodb", "redis", "elasticsearch"]],
  ["Mobile and games", ["mobile-apps", "android", "ios", "flutter", "react-native", "game-engines", "computer-graphics"]],
  ["Data and AI", ["data-analysis", "data-visualization", "power-bi", "tableau", "excel", "statistics", "data-pipelines", "spark", "airflow", "machine-learning", "deep-learning", "computer-vision", "nlp", "ai-agents", "vector-search"]],
  ["Systems and devices", ["memory-management", "concurrency", "processes", "parsing", "performance", "embedded", "electronics", "rtos", "iot", "telecom"]],
  ["Cloud and operations", ["linux", "networking", "windows", "windows-server", "active-directory", "device-management", "glpi", "docker", "containers", "kubernetes", "cloud", "aws", "azure", "gcp", "terraform", "ansible", "ci-cd", "deployment", "monitoring", "automation"]],
  ["Security", ["web-security", "cryptography"]],
  ["Quality and teamwork", ["git", "testing", "functional-testing", "test-automation", "agile", "jira"]],
  ["Business software", ["erp", "sap", "salesforce", "odoo", "servicenow", "dynamics-365", "power-platform", "microsoft-365"]],
];
export const knownSkills: ReadonlySet<string> = new Set([
  ...paths.flatMap((path) => [...path.coreSkills, ...path.tasks]), ...skillGroups.flatMap(([, skills]) => skills)]);

// Readable names for skill slugs. Display only: the stored values stay slugs.
const names: Record<string, string> = {
  c: "C", cpp: "C++", css: "CSS", http: "HTTP", sql: "SQL", auth: "Authentication", "rest-api": "REST API", "ci-cd": "CI/CD",
  typescript: "TypeScript", "api-endpoints": "API endpoints", "ui-components": "UI components", "ui-testing": "UI testing",
  javascript: "JavaScript", php: "PHP", dotnet: "C# and .NET", nodejs: "Node.js", aws: "AWS", matlab: "MATLAB", embedded: "Embedded systems", "ai-agents": "LLMs and AI agents", "power-bi": "Power BI",
  html: "HTML", tailwind: "Tailwind CSS", nextjs: "Next.js", nestjs: "NestJS", fastapi: "FastAPI", graphql: "GraphQL", websockets: "WebSockets", mongodb: "MongoDB", wordpress: "WordPress", "ui-design": "UI design",
  ios: "iOS", "react-native": "React Native", "computer-graphics": "2D and 3D graphics", bash: "Shell scripting", "windows-server": "Windows Server", cloud: "Cloud services", gcp: "Google Cloud",
  "data-visualization": "Charts and dashboards", nlp: "Language processing (NLP)", rtos: "Real-time systems", iot: "Connected devices (IoT)", erp: "Business software (ERP, CRM)", sap: "SAP", servicenow: "ServiceNow", cobol: "COBOL", telecom: "Telecom networks (5G, fibre)", "dynamics-365": "Microsoft Dynamics 365", "power-platform": "Microsoft Power Platform", "microsoft-365": "Microsoft 365", "active-directory": "Active Directory", "device-management": "Device management (SCCM, Intune)", glpi: "GLPI",
};
export function skillLabel(slug: string): string {
  return names[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");
}

// Other ways people write a skill, in English and French.
const also: Record<string, string[]> = {
  "api-endpoints": ["api", "apis", "api development", "developpement d'api"], "database-queries": ["databases", "bases de donnees", "base de donnees"],
  c: ["langage c", "c language", "c/c++", "c, c++", "c et c++", "c and c++", "programming in c"], cpp: ["c++"], dotnet: ["c#", ".net", "asp.net", ".net core", "csharp"], javascript: ["js"], typescript: ["ts"], go: ["golang"],
  java: ["java ee", "jee", "j2ee"], bash: ["bash", "shell", "shell script", "scripts shell"], r: ["langage r", "r language", "rstudio"], html: ["html5"], css: ["css3", "sass", "scss"], tailwind: ["tailwind", "tailwindcss"],
  react: ["reactjs", "react.js"], vue: ["vue.js", "vuejs", "nuxt"], angular: ["angularjs"], nodejs: ["node", "node.js"], nestjs: ["nest.js"], express: ["express.js", "expressjs"], spring: ["spring boot", "spring framework"], "ui-design": ["figma", "ux", "ui/ux", "ux/ui", "ux design"],
  "rest-api": ["rest", "restful", "restful api", "restful apis", "rest apis", "api rest", "apis rest"], auth: ["authentication", "oauth", "oauth2", "jwt", "authentification"], websockets: ["websocket", "socket.io"], microservices: ["micro services"],
  sql: ["mysql", "postgresql", "postgres", "mariadb", "sqlite", "sql server", "pl/sql", "oracle database"], mongodb: ["mongo", "nosql"], elasticsearch: ["elastic", "elk"], "data-modeling": ["data model", "modelisation de donnees"],
  "mobile-apps": ["mobile development", "developpement mobile", "applications mobiles"], android: ["android studio", "jetpack compose"], ios: ["swiftui"], flutter: ["dart"], "game-engines": ["unity", "unity 3d", "unity3d", "unreal engine", "godot"], "computer-graphics": ["opengl", "webgl", "three.js", "raytracing", "3d graphics"],
  "data-analysis": ["pandas", "numpy", "analyse de donnees", "data analytics"], "data-visualization": ["dataviz", "data visualisation", "dashboards", "tableaux de bord", "looker"], "power-bi": ["powerbi"], excel: ["microsoft excel", "ms excel"], statistics: ["statistiques", "stats"],
  "data-pipelines": ["etl", "elt", "data pipeline", "big data"], spark: ["apache spark", "pyspark"], airflow: ["apache airflow"], "machine-learning": ["ml", "apprentissage automatique", "scikit-learn", "sklearn"], "deep-learning": ["pytorch", "tensorflow", "keras"],
  "computer-vision": ["opencv", "vision par ordinateur"], nlp: ["nlp", "natural language processing", "traitement du langage"], "ai-agents": ["llm", "llms", "ai agents", "langchain", "generative ai", "genai", "ia generative", "rag", "prompt engineering"], "vector-search": ["embeddings", "pgvector", "vector database"],
  concurrency: ["multithreading", "threads", "parallelism"], embedded: ["embedded", "embedded c", "systemes embarques", "logiciel embarque", "stm32", "arduino", "microcontrollers", "microcontroleurs", "autosar", "firmware"], electronics: ["electronique"], rtos: ["rtos", "freertos", "systeme temps reel", "systemes temps reel", "linux temps reel"], iot: ["iot", "internet of things", "internet des objets"],
  linux: ["unix", "ubuntu", "debian", "red hat"], networking: ["networks", "reseau", "reseaux", "tcp/ip"], containers: ["containerization", "conteneurs", "conteneurisation"], kubernetes: ["k8s"], cloud: ["cloud", "cloud computing"], aws: ["amazon web services"], azure: ["microsoft azure"], gcp: ["gcp", "google cloud platform"],
  terraform: ["infrastructure as code"], "ci-cd": ["github actions", "gitlab ci", "jenkins", "integration continue", "continuous integration"], deployment: ["deploiement"], monitoring: ["grafana", "prometheus", "zabbix", "nagios", "supervision des systemes", "outils de supervision", "observability"], automation: ["automatisation"],
  "web-security": ["owasp", "pentest", "pentesting", "penetration testing", "cybersecurity", "cybersecurite"], cryptography: ["encryption", "cryptographie", "chiffrement"],
  windows: ["windows 10", "windows 11", "systemes windows", "environnement windows", "environnements windows", "ordinateurs windows", "windows systems", "windows environments"], "windows-server": ["microsoft server"], "device-management": ["sccm", "intune"], "microsoft-365": ["office 365", "o365", "m365"],
  "functional-testing": ["test fonctionnel", "tests fonctionnels", "testing fonctionnel", "functional test", "functional tests"],
  testing: ["test plan", "test plans", "plan de test", "plans de test", "test case", "test cases", "cas de test", "scenarios de test", "unit tests", "unit testing", "tests unitaires", "jest", "vitest", "junit", "pytest"], "test-automation": ["selenium", "cypress", "playwright", "tests automatises", "automated tests", "tests manuels et automatises", "manual and automated tests"], agile: ["scrum", "kanban", "methode agile", "methodes agiles"], erp: ["erp", "crm"], salesforce: ["apex"], sap: ["abap", "successfactors", "s/4hana", "s4hana", "sap hana"], "dynamics-365": ["dynamics 365", "d365", "ms dynamics", "microsoft dynamics"], "power-platform": ["power platform", "power apps", "powerapps", "power automate"],
  telecom: ["telecoms", "telecommunications", "5g", "ftth", "fttx", "volte", "voip"],
};

/** Lower case, no accents, single spaces. ".NET" keeps its dot as a word, or "salaire net" would match it. */
const words = (text: string) => ` ${text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/(^|[^a-z0-9])\.net\b/g, "$1dotnet").replace(/[^a-z0-9+#]+/g, " ").trim()} `;
const namesOf = new Map([...knownSkills].map((skill) => [skill, [...new Set([skillLabel(skill), skill, ...(also[skill] ?? [])].map(words))]]));
const byName = new Map([...namesOf].reverse().flatMap(([skill, all]) => all.map((name) => [name.replaceAll(" ", ""), skill] as const)));

/** What someone typed as a skill: one we know under any of its names, or their own as a slug. Null when it can't be one. */
export function toSkill(text: string): string | null {
  const known = byName.get(words(text).replaceAll(" ", ""));
  if (known) return known;
  const slug = words(text).replace(/[+#]/g, " ").trim().replace(/ +/g, "-");
  return slug.length >= 2 && slug.length <= 40 && /[a-z]/.test(slug) ? slug : null;
}

/** Skills a student wrote themselves, checked again on the server. Null when one of them can't be a skill. */
export function ownSkills(values: unknown, max = 20): string[] | null {
  if (!Array.isArray(values) || values.length > max) return null;
  const slugs = values.map((value) => typeof value === "string" && value.length <= 60 ? toSkill(value) : null);
  return slugs.includes(null) ? null : [...new Set(slugs as string[])];
}

/** Skills whose name, or another name for them, contains what is typed. Names that start with it come first. */
export function searchSkills(text: string, limit = 8): string[] {
  const typed = words(text).trimEnd();
  if (typed.trim().length < 1) return [];
  const rank = (all: string[]) => all.some((name) => name.trim() === typed.trim()) ? 0 : all.some((name) => name.startsWith(typed)) ? 1 : typed.trim().length > 1 && all.some((name) => name.includes(typed.trim())) ? 2 : 9;
  return [...namesOf].map(([skill, all]) => [skill, rank(all)] as const).filter(([, r]) => r < 9).sort((a, b) => a[1] - b[1] || skillLabel(a[0]).localeCompare(skillLabel(b[0]))).slice(0, limit).map(([skill]) => skill);
}

// Everyday words: seeing one in a text proves nothing. For the capitalised ones, the capital letter inside a sentence does.
const everyday = new Set(["c", "r", "go", "rust", "spring", "swift", "excel", "express", "ruby", "forms", "performance", "testing", "processes", "containers", "auth", "rest", "node", "js", "ts", "ml", "ux", "shell", "stats", "threads", "dart", "elastic", "apex", "unity", "embedded", "cloud", "windows"].map(words));
const proper = ["go", "rust", "spring", "swift", "excel", "express", "ruby", "embedded", "cloud"];

/** The skills a text names, in the order it names them. Plain rules, no AI, so it also runs in the browser. */
export function skillsIn(raw: string): string[] {
  const text = raw.replace(/https?:\/\/\S+/gi, " ").replace(/\bllama\.cpp\b/gi, "LLM"); // a link is no proof of HTTP, nor llama.cpp of C++
  const plain = words(text), found = new Map<string, number>();
  for (const [skill, all] of namesOf) {
    const at = all.filter((name) => !everyday.has(name)).map((name) => plain.indexOf(name)).filter((i) => i >= 0);
    if (at.length) found.set(skill, Math.min(...at));
  }
  for (const skill of proper) {
    const name = skill.charAt(0).toUpperCase() + skill.slice(1);
    const hit = [...text.matchAll(new RegExp(`(?<![\\w+#])${name}(?![\\w+#])`, "g"))].find((m) => !/(^|[.!?]\s*|\n\s*)$/.test(text.slice(0, m.index)));
    if (hit && !found.has(skill)) found.set(skill, hit.index);
  }
  return [...found].sort((a, b) => a[1] - b[1]).map(([skill]) => skill);
}

// A precise tool also shows the general skill behind it. One way only: React doesn't show Next.js.
const behind: Record<string, string[]> = {
  "rest-api": ["api-endpoints"], graphql: ["api-endpoints"], typescript: ["javascript"], react: ["javascript"], vue: ["javascript"], angular: ["typescript", "javascript"], nodejs: ["javascript"],
  nextjs: ["react", "javascript"], "react-native": ["react", "javascript", "mobile-apps"], android: ["mobile-apps"], ios: ["mobile-apps"], flutter: ["mobile-apps"], tailwind: ["css"],
  nestjs: ["nodejs", "typescript", "javascript"], express: ["nodejs", "javascript"], spring: ["java"], laravel: ["php"], symfony: ["php"], django: ["python"], flask: ["python"], fastapi: ["python"],
  aws: ["cloud"], azure: ["cloud"], gcp: ["cloud"], kubernetes: ["containers"], terraform: ["automation"], ansible: ["automation"], "test-automation": ["testing"], rtos: ["embedded"],
  "power-bi": ["data-visualization"], tableau: ["data-visualization"], "deep-learning": ["machine-learning"], sap: ["erp"], salesforce: ["erp"], odoo: ["erp"], servicenow: ["erp"], "dynamics-365": ["erp"], "active-directory": ["windows-server"], "functional-testing": ["testing"],
};
export const skillsShownBy = (skill: string): string[] => [skill, ...(behind[skill] ?? [])];

/** Installed or built files: they say nothing about what the student wrote. */
export const generatedPath = /(^|\/)(node_modules|vendor|dist|build|\.next|out|target|venv|\.venv|__pycache__)\//;

/** "Docker, SQL (Inception), C (minishell) and 2 more": skills shown by the same projects share one mention. */
export function proofText(shown: readonly { skill: string; projects: readonly string[] }[], max = 4): string {
  const byProjects = new Map<string, string[]>();
  for (const { skill, projects } of shown.slice(0, max)) {
    const where = projects.length ? ` (${projects.slice(0, 2).join(", ")}${projects.length > 2 ? ` and ${projects.length - 2} more` : ""})` : "";
    byProjects.set(where, [...(byProjects.get(where) ?? []), skill]);
  }
  return [...byProjects].toSorted(([a], [b]) => Number(!a) - Number(!b)).map(([where, skills]) => skills.join(", ") + where).join(", ") + (shown.length > max ? ` and ${shown.length - max} more` : "");
}
