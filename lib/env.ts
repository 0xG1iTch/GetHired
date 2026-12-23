// Single server-side reader for environment variables (PLAN-12, SRC-39).
// Do not read process.env anywhere else, and never import this file from a client component.
import { z } from "zod";

const blankToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const OptionalText = z.preprocess(blankToUndefined, z.string().min(1).optional());
const OptionalHttpUrl = z.preprocess(blankToUndefined, z.url({ protocol: /^https?$/ }).optional());

export const ServerEnvSchema = z
  .object({
    APP_URL: OptionalHttpUrl,
    SUPABASE_URL: OptionalHttpUrl,
    SUPABASE_PUBLISHABLE_KEY: OptionalText,
    SUPABASE_SECRET_KEY: OptionalText,
    SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID: OptionalText,
    SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET: OptionalText,
    FORTYTWO_OFFERS_ENABLED: z.preprocess(blankToUndefined, z.enum(["true","false"]).optional()),
    FORTYTWO_CLIENT_ID: OptionalText,
    FORTYTWO_CLIENT_SECRET: OptionalText,
    MODEL_BASE_URL: OptionalHttpUrl,
    MODEL_NAME: OptionalText,
    MODEL_API_KEY: OptionalText,
    MODEL_REASONING_EFFORT: z.preprocess(blankToUndefined, z.enum(["none", "minimal", "low", "medium", "high", "xhigh", "max"]).optional()),
  })
  .superRefine((env, ctx) => {
    if (!!env.SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID !== !!env.SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET) {
      ctx.addIssue({ code: "custom", path: [env.SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID
        ? "SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET" : "SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID"],
        message: "Both local GitHub OAuth settings are required together." });
    }
    const modelKeys = ["MODEL_BASE_URL", "MODEL_NAME", "MODEL_API_KEY"] as const;
    if (modelKeys.some((key) => env[key]) && !modelKeys.every((key) => env[key])) {
      for (const key of modelKeys) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when any MODEL_* value is set.`,
          });
        }
      }
    }

    const key42 = ["FORTYTWO_CLIENT_ID", "FORTYTWO_CLIENT_SECRET"] as const;
    if (key42.some((key) => env[key]) && !key42.every((key) => env[key])) {
      for (const key of key42) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when any FORTYTWO_* value is set.`,
          });
        }
      }
    }
  });

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export class EnvError extends Error {
  readonly details: string[];
  constructor(details: string[]) {
    super(`Invalid server environment: ${details.join("; ")}. Check .env.example and .env.local.`);
    this.details = details;
    this.name = "EnvError";
  }
}

// Parses one source without touching process.env, so tests can pass plain objects.
// Error text lists key names and messages only; it never includes a value.
export function parseServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const parsed = ServerEnvSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => {
      const key = issue.path[0] ?? "env";
      return `${String(key)}: ${issue.message}`;
    });
    throw new EnvError([...new Set(details)]);
  }
  return parsed.data;
}

let cached: ServerEnv | undefined;

// Parsed once per server process. Optional groups stay unset, so the app runs without them.
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
