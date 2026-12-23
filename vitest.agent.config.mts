import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "") } },
  test: { include: ["tests/m6-live.eval.ts"], testTimeout: 1_000_000, env: Object.fromEntries(Object.entries(existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {}).filter(([key]) => key.startsWith("MODEL_"))) },
});
