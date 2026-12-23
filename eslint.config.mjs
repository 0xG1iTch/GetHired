import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The agent only reads, through services (docs/architecture.md, ARCH-18).
  {
    files: ["agent/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ regex: "(^|/)(sources|lib/supabase|lib/env|lib/model)(/|$)|^@supabase/|^@ai-sdk/openai-compatible$", message: "The agent calls services/, never the database, a provider or the server settings (ARCH-18)." }] }],
    },
  },
  {
    files: ["services/**/*.ts", "sources/**/*.ts", "lib/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ regex: "(^|/)(app|agent|components)/", message: "Imports flow app and agent -> services -> sources and lib." }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
