import { afterEach, expect, test, vi } from "vitest";
import { getPublicRepository, listPublicRepositories } from "@/sources/github";
const repo = { id: 1, name: "demo", full_name: "student/demo", html_url: "https://github.com/student/demo", private: false, owner: { login: "student" }, default_branch: "main" };
afterEach(() => vi.unstubAllGlobals());
test("A4 public adapter excludes private and foreign repositories", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([repo, { ...repo, private: true }, { ...repo, owner: { login: "other" } }])));
  expect(await listPublicRepositories("student")).toEqual([repo]);
});
test("A4 revalidates selected repository ownership on import", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ...repo, owner: { login: "other" } })));
  await expect(getPublicRepository("student", "demo")).rejects.toMatchObject({ code: "forbidden" });
});
test("A4 provider failures remain bounded and never disclose the response body", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response("private upstream details", { status: 429 })); vi.stubGlobal("fetch", fetcher);
  await expect(getPublicRepository("student", "demo")).rejects.toMatchObject({ code: "provider-unavailable" });
  expect(fetcher.mock.calls[0][0]).toBe("https://api.github.com/repos/student/demo");
  expect(fetcher.mock.calls[0][1].redirect).toBe("error");
  expect(fetcher.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
});
