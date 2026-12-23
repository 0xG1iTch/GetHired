import { afterEach, expect, test, vi } from "vitest";
import { allPublicRepositories, getPublicRepository, listPublicRepositories } from "@/sources/github";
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

test("automatic GitHub sync pages past filtered results, checks stable owner IDs and deduplicates", async () => {
  const owned = { ...repo, owner:{login:"student",id:42} };
  const first = Array.from({length:100},(_,i)=>({...owned,id:i+1,private:i===1}));
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json(first)).mockResolvedValueOnce(Response.json([
    owned, {...owned,id:101}, {...owned,id:102,owner:{login:"student",id:13}},
  ]));
  vi.stubGlobal("fetch",fetcher);
  const repos = await allPublicRepositories("student","42","fixture-token");
  expect(repos).toHaveLength(100);
  expect(repos.map(r=>r.id)).not.toContain(2);
  expect(repos.at(-1)?.id).toBe(101);
  expect(fetcher.mock.calls[1][0]).toContain("&page=2");
  expect(fetcher.mock.calls[0][0]).not.toContain("fixture-token");
});

test("automatic GitHub sync fails closed if a later page fails", async () => {
  const first = Array.from({length:100},(_,i)=>({...repo,owner:{login:"student",id:42},id:i+1}));
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json(first)).mockResolvedValueOnce(new Response(null,{status:429})));
  await expect(allPublicRepositories("student","42")).rejects.toMatchObject({code:"provider-unavailable"});
});
