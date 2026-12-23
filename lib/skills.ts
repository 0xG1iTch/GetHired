// Readable names for skill slugs. Display only: the stored values stay slugs.
const names: Record<string, string> = {
  c: "C", cpp: "C++", css: "CSS", http: "HTTP", sql: "SQL", "rest-api": "REST API", "ci-cd": "CI/CD",
  typescript: "TypeScript", "api-endpoints": "API endpoints", "ui-components": "UI components", "ui-testing": "UI testing",
};
export function skillLabel(slug: string): string {
  return names[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");
}

/** Installed or built files: they say nothing about what the student wrote. */
export const generatedPath = /(^|\/)(node_modules|vendor|dist|build|\.next|out|target|venv|\.venv|__pycache__)\//;
