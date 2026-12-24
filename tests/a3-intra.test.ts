import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as start } from "@/app/api/connect/42/route";
import { GET as callback } from "@/app/api/connect/42/callback/route";
import { identity, applyImport, createAccount, linkProvider, disconnectProvider } from "@/services/identity";
import { completeIntraLink } from "@/services/identity/intra";
import { getServerEnv } from "@/lib/env";
import { normalizeIntraProfile } from "@/sources/fortytwo";
import { viewer } from "@/fixtures/demo";
vi.mock("@/services/identity/intra", () => ({ completeIntraLink: vi.fn() }));
vi.mock("@/lib/env", () => ({ getServerEnv: vi.fn() }));
beforeEach(() => {
  vi.clearAllMocks(); vi.spyOn(identity, "getViewer").mockResolvedValue(viewer);
  vi.mocked(getServerEnv).mockReturnValue({ APP_URL: "https://gethired.test", FORTYTWO_CLIENT_ID: "fictional-id", FORTYTWO_CLIENT_SECRET: "fictional-secret" });
});
async function begin(query = "") {
  const response = await start(new NextRequest("https://gethired.test/api/connect/42" + query));
  return { response, cookie: response.cookies.get("gethired-intra")!.value, url: new URL(response.headers.get("location")!) };
}
function request(cookie: string, state: string) {
  const req = new NextRequest(`https://gethired.test/api/connect/42/callback?code=fictional&state=${state}`);
  req.cookies.set("gethired-intra", cookie); return req;
}
test("A3 starts state + PKCE bound to current account, without exposing a secret", async () => {
  const { response, cookie, url } = await begin();
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  expect(url.searchParams.get("redirect_uri")).toBe("https://gethired.test/api/connect/42/callback");
  expect(url.href).not.toContain("fictional-secret");
  expect(JSON.parse(cookie).userId).toBe(viewer.userId);
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  expect(response.headers.get("set-cookie")).toContain("Secure");
});
test.each(["wrong-state", "expired", "different-account", "missing-cookie"])("A3 refuses %s before import and clears transaction", async failure => {
  const { cookie, url } = await begin(); const parsed = JSON.parse(cookie);
  if (failure === "expired") parsed.issuedAt -= 700_000;
  if (failure === "different-account") parsed.userId = "22222222-2222-4222-8222-222222222222";
  const res = await callback(request(failure === "missing-cookie" ? "" : JSON.stringify(parsed), failure === "wrong-state" ? "wrong" : url.searchParams.get("state")!));
  expect(completeIntraLink).not.toHaveBeenCalled();
  expect(res.headers.get("location")).toContain("intra=failed");
  expect(res.cookies.get("gethired-intra")?.value).toBe("");
});
test("A3 failure can be retried with a fresh transaction, success carries no token", async () => {
  vi.mocked(completeIntraLink).mockRejectedValueOnce(new Error("private provider detail"));
  const first = await begin(); const failed = await callback(request(first.cookie, first.url.searchParams.get("state")!));
  expect(failed.headers.get("location")).toContain("intra=failed");
  const second = await begin(); expect(second.cookie).not.toEqual(first.cookie);
  const success = await callback(request(second.cookie, second.url.searchParams.get("state")!));
  expect(success.headers.get("location")).toContain("intra=connected");
  expect(await success.text()).toBe("");
});
test("A3 normalizes completed projects only, deduplicates and drops provider tokens", () => {
  const project = { id: 1, name: "Fictional shell", slug: "fictional-shell" };
  const parsed = normalizeIntraProfile({ id: 12, login: "fictional", access_token: "never-store", projects_users: [
    { status: "finished", "validated?": true, cursus_ids: [21], project }, { status: "finished", "validated?": true, cursus_ids: [21], project },
    { status: "in_progress", "validated?": null, project: { ...project, id: 2 } },
  ] });
  expect(parsed.projects).toHaveLength(1); expect(JSON.stringify(parsed)).not.toContain("never-store");
});
test("A3 disconnected reservation refuses imports until explicit reconnect", () => {
  const result = linkProvider({ accounts: [createAccount("a")], links: [] }, "a", { provider: "42", providerId: "1", login: "fictional" });
  if (!result.ok) throw new Error("Fixture setup failed");
  const disconnected = disconnectProvider(result.store, "a", "42").store;
  expect(() => applyImport(disconnected, "a", { provider: "42", outcome: "success", projects: [] })).toThrow("Reconnect");
  const reconnected = linkProvider(disconnected, "a", { provider: "42", providerId: "1", login: "fictional" });
  if (!reconnected.ok) throw new Error("Reconnect failed");
  expect(applyImport(reconnected.store, "a", { provider: "42", outcome: "success", projects: [] }).status).toBe("connected");
});

test("42 imports only validated 42cursus work, even when a Piscine project passed", () => {
  const row = (id: number, slug: string, cursus_ids?: number[]) => ({
    project: { id, name:slug, slug }, "validated?":true, status:"finished", cursus_ids,
  });
  const profile = normalizeIntraProfile({id:123, login:"fictional", projects_users:[
    row(1,"libft",[21]), row(2,"c-00",[9]), row(3,"C-Piscine-Shell-00",[21,9]),
    row(4,"unknown"), row(5,"other",[22]), row(6,"minishell",[21,42]),
    {...row(7,"retry",[21]),"validated?":false}, {...row(8,"incomplete",[21]),status:"in_progress"},
  ]});
  expect(profile.projects.map(p=>p.name)).toEqual(["libft","minishell"]);
});

test.each([["?from=settings", "/settings/connections"], ["?from=other", "/connections"]])("42 returns to the local starting page for %s", async (query, path) => {
  const { cookie, url } = await begin(query);
  const response = await callback(request(cookie, url.searchParams.get("state")!));
  expect(response.headers.get("location")).toBe("https://gethired.test" + path + "?intra=connected");
});

test("refresh from offers returns to the 42 list", async () => {
  const {cookie,url} = await begin("?from=offers");
  const response = await callback(request(cookie, url.searchParams.get("state")!));
  expect(response.headers.get("location")).toBe("https://gethired.test/opportunities?scope=42&intra=connected");
});
