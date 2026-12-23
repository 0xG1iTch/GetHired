import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { createSessionClient } from "@/services/identity/client";
import { getServerEnv } from "@/lib/env";
import { GET as signIn } from "@/app/auth/sign-in/route";
import { GET as callback } from "@/app/auth/callback/route";
import { POST as signOut } from "@/app/auth/sign-out/route";
import { syncGithubProjects } from "@/services/projects";
import { proxy } from "@/proxy";

vi.mock("@/services/projects", () => ({ syncGithubProjects: vi.fn() }));
vi.mock("@/services/identity/client", () => ({ createSessionClient: vi.fn() }));
vi.mock("@/lib/env", () => ({ getServerEnv: vi.fn() }));
const origin = "https://gethired.test";
const auth = {
  signInWithOAuth: vi.fn(), exchangeCodeForSession: vi.fn(), setSession: vi.fn(),
  signOut: vi.fn(), getClaims: vi.fn(),
};
const upsert = vi.fn();
const profile = vi.fn();
let adapter: Parameters<typeof createSessionClient>[0];
const writeCookies = () => adapter.setAll?.([
  { name: "sb-test-auth-token", value: "new-session", options: { httpOnly: true, secure: true, path: "/" } },
], { "Cache-Control": "private, no-store", Pragma: "no-cache", Expires: "0" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getServerEnv).mockReturnValue({ APP_URL: origin, SUPABASE_URL: "https://supabase.test", SUPABASE_PUBLISHABLE_KEY: "test" });
  vi.mocked(createSessionClient).mockImplementation((cookies) => {
    adapter = cookies;
    return { auth, from: () => ({ upsert, select: () => ({ eq: () => ({ maybeSingle: profile }) }) }) } as unknown as ReturnType<typeof createSessionClient>;
  });
  auth.signInWithOAuth.mockImplementation(async () => {
    await adapter.setAll?.([{ name: "verifier", value: "test-verifier", options: { httpOnly: true } }], {});
    return { data: { url: "https://supabase.test/auth/v1/authorize?provider=github" }, error: null };
  });
  auth.exchangeCodeForSession.mockResolvedValue({ data: { session: {
    access_token: "app-access", refresh_token: "app-refresh", provider_token: "never-persist-this",
  } }, error: null });
  auth.setSession.mockImplementation(async () => {
    await writeCookies();
    return { data: { user: { id: "student" } }, error: null };
  });
  auth.signOut.mockResolvedValue({ error: null });
  auth.getClaims.mockImplementation(async () => { await writeCookies(); return { data: { claims: {} }, error: null }; });
  profile.mockResolvedValue({ data: null });
  upsert.mockResolvedValue({ error: null });
});

describe("A1 OAuth routes and session refresh", () => {
  test("starts only GitHub OAuth, saves verifier cookie, and uses the configured callback", async () => {
    const response = await signIn(new NextRequest(`${origin}/auth/sign-in?next=https://other.test`));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toContain("provider=github");
    expect(response.cookies.get("verifier")?.value).toBe("test-verifier");
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({ provider: "github", options: {
      redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true,
    } });
  });

  test("exchanges the code, persists only app tokens, preserves profile, and ignores external return URLs", async () => {
    const response = await callback(new NextRequest(`${origin}/auth/callback?code=test&next=//other.test`));
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("test");
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: "app-access", refresh_token: "app-refresh" });
    expect(upsert).toHaveBeenCalledWith({ user_id: "student" }, { onConflict: "user_id", ignoreDuplicates: true });
    expect(response.headers.get("location")).toBe(`${origin}/connections`);
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("new-session");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  test.each(["", "?error=access_denied", "?code=x&error=access_denied"])("refuses missing/cancelled callback %s", async (query) => {
    const response = await callback(new NextRequest(`${origin}/auth/callback${query}`));
    expect(response.headers.get("location")).toBe(`${origin}/sign-in?error=1`);
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  test("failed code/PKCE exchange creates no profile", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ data: { session: null }, error: { message: "bad verifier" } });
    const response = await callback(new NextRequest(`${origin}/auth/callback?code=wrong`));
    expect(response.headers.get("location")).toBe(`${origin}/sign-in?error=1`);
    expect(upsert).not.toHaveBeenCalled();
  });

  test("profile failure clears the new session and returns the error path", async () => {
    upsert.mockResolvedValue({ error: { code: "offline" } });
    const response = await callback(new NextRequest(`${origin}/auth/callback?code=test`));
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(response.headers.get("location")).toBe(`${origin}/sign-in?error=1`);
  });

  test("proxy passes refreshed cookies to both downstream request and browser with no-cache headers", async () => {
    const request = new NextRequest(`${origin}/profile`);
    const response = await proxy(request);
    expect(auth.getClaims).toHaveBeenCalledOnce();
    expect(request.cookies.get("sb-test-auth-token")?.value).toBe("new-session");
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("new-session");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("pragma")).toBe("no-cache");
  });

  test("sign-out accepts only a same-origin POST", async () => {
    const foreign = await signOut(new NextRequest(`${origin}/auth/sign-out`, {
      method: "POST", headers: { origin: "https://other.test" },
    }));
    expect(foreign.status).toBe(403);
    expect(auth.signOut).not.toHaveBeenCalled();
    const response = await signOut(new NextRequest(`${origin}/auth/sign-out`, { method: "POST", headers: { origin } }));
    expect(response.headers.get("location")).toBe(`${origin}/sign-in`);
  });
});

test("local Docker OAuth opens the host API in the browser and preserves the callback", async () => {
  vi.mocked(getServerEnv).mockReturnValue({ APP_URL: "http://localhost:3001", SUPABASE_URL: "http://host.docker.internal:54321", SUPABASE_PUBLISHABLE_KEY: "test" });
  auth.signInWithOAuth.mockResolvedValueOnce({ data: { url: "http://host.docker.internal:54321/auth/v1/authorize?provider=github" }, error: null });
  const response = await signIn(new NextRequest("http://localhost:3001/auth/sign-in"));
  expect(response.headers.get("location")).toBe("http://127.0.0.1:54321/auth/v1/authorize?provider=github");
  expect(auth.signInWithOAuth).toHaveBeenCalledWith({ provider: "github", options: {
    redirectTo: "http://localhost:3001/auth/callback", skipBrowserRedirect: true,
  } });
});

test.each([false,true])("GitHub OAuth refreshes chosen repositories and preserves sign-in on import failure (%s)", async failed => {
  const user = { id:"student", identities:[{ provider:"github", id:"12", identity_data:{ user_name:"fictional" } }] };
  auth.setSession.mockResolvedValueOnce({ data:{user}, error:null });
  if (failed) vi.mocked(syncGithubProjects).mockRejectedValueOnce(new Error("rate limit"));
  else vi.mocked(syncGithubProjects).mockResolvedValueOnce(14);
  const response = await callback(new NextRequest(origin + "/auth/callback?code=test"));
  expect(syncGithubProjects).toHaveBeenCalledWith(user,"never-persist-this");
  expect(response.headers.get("location")).toBe(origin + "/connections?github=" + (failed ? "retry" : "14"));
  expect(auth.signOut).not.toHaveBeenCalled();
});

test("a student with a saved career path resumes the briefing after sign-in", async () => {
  profile.mockResolvedValueOnce({ data: { active_path_id: "backend" } });
  const response = await callback(new NextRequest(origin + "/auth/callback?code=test"));
  expect(response.headers.get("location")).toBe(origin + "/agent");
});
