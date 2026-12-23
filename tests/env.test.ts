import { describe, expect, test } from "vitest";
import { EnvError, parseServerEnv } from "@/lib/env";

const emptyEnv = {
  SUPABASE_URL: undefined,
  SUPABASE_PUBLISHABLE_KEY: undefined,
  SUPABASE_SECRET_KEY: undefined,
  FORTYTWO_CLIENT_ID: undefined,
  FORTYTWO_CLIENT_SECRET: undefined,
  MODEL_BASE_URL: undefined,
  MODEL_NAME: undefined,
  MODEL_API_KEY: undefined,
};

describe("server environment", () => {
  test("an empty or blank environment parses with optional groups unset", () => {
    expect(parseServerEnv({})).toEqual(emptyEnv);
    expect(
      parseServerEnv({
        SUPABASE_URL: "",
        SUPABASE_PUBLISHABLE_KEY: "  ",
        MODEL_NAME: "",
        FORTYTWO_CLIENT_ID: "",
      }),
    ).toEqual(emptyEnv);
  });

  test("complete model and 42 groups parse", () => {
    const env = parseServerEnv({
      MODEL_BASE_URL: "https://api.example.com/v1",
      MODEL_NAME: "tool-model",
      MODEL_API_KEY: "test-key",
      FORTYTWO_CLIENT_ID: "client-id",
      FORTYTWO_CLIENT_SECRET: "client-secret",
      SUPABASE_URL: "http://127.0.0.1:54321",
    });

    expect(env.MODEL_BASE_URL).toBe("https://api.example.com/v1");
    expect(env.MODEL_NAME).toBe("tool-model");
    expect(env.MODEL_API_KEY).toBe("test-key");
    expect(env.FORTYTWO_CLIENT_SECRET).toBe("client-secret");
    expect(env.SUPABASE_URL).toBe("http://127.0.0.1:54321");
  });

  test("a partial model group fails and names the missing key", () => {
    expect(() =>
      parseServerEnv({
        MODEL_BASE_URL: "https://api.example.com/v1",
        MODEL_NAME: "tool-model",
      }),
    ).toThrow(/MODEL_API_KEY/);
  });

  test("a partial 42 group fails and names the missing key", () => {
    expect(() => parseServerEnv({ FORTYTWO_CLIENT_ID: "client-id" })).toThrow(
      /FORTYTWO_CLIENT_SECRET/,
    );
  });

  test("URLs must use http or https", () => {
    expect(() =>
      parseServerEnv({
        MODEL_BASE_URL: "ftp://api.example.com/v1",
        MODEL_NAME: "tool-model",
        MODEL_API_KEY: "test-key",
      }),
    ).toThrow(EnvError);
    expect(() =>
      parseServerEnv({ SUPABASE_URL: "javascript:alert(1)" }),
    ).toThrow(EnvError);
  });

  test("errors name keys only and never echo values", () => {
    try {
      parseServerEnv({
        MODEL_BASE_URL: "ftp://api.example.com/v1",
        MODEL_NAME: "tool-model",
        MODEL_API_KEY: "sk-secret-value",
      });
      throw new Error("expected parseServerEnv to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError);
      const message = (error as EnvError).message;
      expect(message).toContain("MODEL_BASE_URL");
      expect(message).not.toContain("sk-secret-value");
      expect(message).not.toContain("ftp://api.example.com/v1");
    }
  });
});

test("local GitHub OAuth keys must be paired and blanks disable the provider", () => {
  expect(parseServerEnv({ SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID: "", SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET: "" }).SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET).toBeUndefined();
  expect(() => parseServerEnv({ SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID: "fixture" })).toThrow(/SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET/);
  expect(() => parseServerEnv({ SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET: "fixture" })).toThrow(/SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID/);
});
