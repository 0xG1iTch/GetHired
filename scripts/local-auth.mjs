// A1: pass only local GitHub OAuth settings to Supabase. Never print CLI keys.
import { existsSync, readFileSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";
import { parseServerEnv } from "../lib/env.ts";

const local = parseServerEnv(existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {});
const id = local.SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID;
const secret = local.SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET;


const args = ["--yes", "supabase@3.7.0", "start"];
if (id && secret) {
  // Keep the checked-in config usable without credentials in CI. Only references go on disk.
  const root = resolve("supabase/.temp/github-local");
  const dir = resolve(root, "supabase");
  mkdirSync(dir, { recursive: true });
  const config = readFileSync("supabase/config.jsonc", "utf8");
  const enabled = config.replace(/("github":\s*\{\s*"enabled":\s*)false/, "$1true");
  if (enabled === config) throw new Error("Missing local GitHub provider configuration.");
  writeFileSync(resolve(dir, "config.jsonc"), enabled);
  for (const name of ["migrations", "seed.sql", "functions"]) {
    const target = resolve("supabase", name);
    const link = resolve(dir, name);
    if (existsSync(target) && !existsSync(link)) symlinkSync(target, link);
  }
  args.push("--workdir", root);
}
execFileSync("npx", args, {
  stdio: ["ignore", "ignore", "inherit"],
  env: { ...process.env, SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID: id ?? "", SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET: secret ?? "" },
});
