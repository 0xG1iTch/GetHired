import paths from "@/fixtures/paths.json";

// What employers ask for and repositories show, beyond the skills of our five career paths.
const more = ["python", "java", "javascript", "php", "dotnet", "kotlin", "go", "rust", "angular", "vue", "nodejs", "spring", "android", "flutter",
  "git", "kubernetes", "aws", "azure", "embedded", "matlab", "test-automation", "machine-learning", "data-analysis", "ai-agents", "power-bi"];
/** The one skill list for evidence, job offers and the AI (SRC-33). */
export const knownSkills: ReadonlySet<string> = new Set([...paths.flatMap((path) => [...path.coreSkills, ...path.tasks]), ...more]);

// Readable names for skill slugs. Display only: the stored values stay slugs.
const names: Record<string, string> = {
  c: "C", cpp: "C++", css: "CSS", http: "HTTP", sql: "SQL", "rest-api": "REST API", "ci-cd": "CI/CD",
  typescript: "TypeScript", "api-endpoints": "API endpoints", "ui-components": "UI components", "ui-testing": "UI testing",
  javascript: "JavaScript", php: "PHP", dotnet: ".NET", nodejs: "Node.js", aws: "AWS", matlab: "MATLAB", embedded: "Embedded systems", "ai-agents": "LLMs and AI agents", "power-bi": "Power BI",
};
export function skillLabel(slug: string): string {
  return names[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");
}

/** Installed or built files: they say nothing about what the student wrote. */
export const generatedPath = /(^|\/)(node_modules|vendor|dist|build|\.next|out|target|venv|\.venv|__pycache__)\//;
