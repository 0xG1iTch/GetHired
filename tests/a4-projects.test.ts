import { beforeEach, expect, test, vi } from "vitest";
import { refreshGithubProjects, importRepositories, addManualProject, importChoices, removeProject } from "@/services/projects";
import { requireIdentitySession } from "@/services/identity/session";
import { importClient } from "@/services/identity/admin";
import { allPublicRepositories, getPublicRepository } from "@/sources/github";
import { viewer } from "@/fixtures/demo";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));
vi.mock("@/sources/github", () => ({ allPublicRepositories: vi.fn(), getPublicRepository: vi.fn() }));
const repo = { id: 5, name: "fictional", full_name: "student/fictional", html_url: "https://github.com/student/fictional", private: false, owner: { login: "student" }, default_branch: "main" };
const projects = new Map<string, unknown>();
const answer = (data: { id: string }[]) => ({ select: () => Object.assign(Promise.resolve({ data, error: null }), { single: async () => ({ data: data[0], error: null }) }) });
const upsert = vi.fn((input: Record<string, unknown> | Record<string, unknown>[], options: { onConflict: string }) => {
  expect(options.onConflict).toBe("user_id,source,external_id");
  const rows = [input].flat();
  for (const row of rows) projects.set(`${row.user_id}:${row.source}:${row.external_id}`, row);
  return answer(rows.map(row => ({ id: `id-${row.external_id}` })));
});
const insert = vi.fn(() => answer([{ id: "id-manual" }]));
const pick = (repository: string, sameAs: string | null = null) => ({ repository, sameAs });
// What the student's own session can see: only the 42 project in `owned`.
const owned = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const query = { select: () => query, eq: () => query, in: async (_: string, ids: string[]) => ({ data: ids.filter(id => id === owned).map(id => ({ id })), error: null }) };
beforeEach(() => {
  vi.clearAllMocks(); projects.clear();
  vi.mocked(requireIdentitySession).mockResolvedValue({ client: { from: () => query }, user: { id: viewer.userId, identities: [{ provider: "github", identity_data: { user_name: "student" } }] } } as never);
  vi.mocked(importClient).mockReturnValue({ from: () => ({ upsert, insert }) } as never);
  vi.mocked(getPublicRepository).mockResolvedValue(repo);
});
test("A4 importing selected public repositories twice is idempotent and keeps other sources", async () => {
  projects.set(`${viewer.userId}:42:existing`, { source: "42" });
  expect(await importRepositories(viewer, [pick("fictional"), pick("fictional")])).toEqual(["id-5"]); await importRepositories(viewer, [pick("fictional")]);
  expect(projects.size).toBe(2);
  expect(getPublicRepository).toHaveBeenCalledTimes(2);
  expect([...projects.values()]).toContainEqual({ user_id: viewer.userId, source: "github", external_id: "5", name: "fictional", url: "https://github.com/student/fictional", archived: false, same_as: null });
});
test("A4 validates selection and doesn't persist partial results on provider failure", async () => {
  await expect(importRepositories(viewer, [pick("../private")])).rejects.toThrow();
  vi.mocked(getPublicRepository).mockRejectedValueOnce(new Error("offline"));
  await expect(importRepositories(viewer, [pick("fictional")])).rejects.toThrow();
  expect(upsert).not.toHaveBeenCalled();
});
test("A4 rechecks authentication before privileged access", async () => {
  vi.mocked(requireIdentitySession).mockRejectedValueOnce(new Error("forbidden"));
  await expect(importRepositories(viewer, [pick("fictional")])).rejects.toThrow("forbidden");
  expect(importClient).not.toHaveBeenCalled();
});
test("M3 manual projects require a name and are saved under the verified owner", async () => {
  await expect(addManualProject(viewer, "  ")).rejects.toMatchObject({ code: "invalid" });
  await addManualProject(viewer, " My project ");
  expect(insert).toHaveBeenCalledWith({ user_id: viewer.userId, source: "manual", name: "My project" });
});
test("ARCH-45 a repository can be linked to the student's own 42 project, never to someone else's", async () => {
  await importRepositories(viewer, [pick("fictional", owned)]);
  expect(projects.get(`${viewer.userId}:github:5`)).toMatchObject({ same_as: owned });
  upsert.mockClear();
  await expect(importRepositories(viewer, [pick("fictional", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb")])).rejects.toMatchObject({ code: "invalid" });
  expect(upsert).not.toHaveBeenCalled();
});
test("A4 a team repository is looked up under its owner, and keeps that address", async () => {
  await importRepositories(viewer, [pick("teammate/fictional")]);
  expect(getPublicRepository).toHaveBeenCalledWith("student", "fictional", "teammate");
  expect(projects.get(`${viewer.userId}:github:5`)).toMatchObject({ url: "https://github.com/teammate/fictional" });
});
test("M3 skills learned outside a project share one entry per student", async () => {
  await addManualProject(viewer, null); await addManualProject(viewer, null);
  expect([...projects.keys()]).toEqual([`${viewer.userId}:manual:elsewhere`]);
});
test("A4 the picker shows every repository at once: likely 42 matches, then the newest, forks last", async () => {
  const saved = [{ id: owned, source: "42", name: "ft_transcendence", url: null, same_as: null }, { id: "mine", source: "github", name: "old", url: "https://github.com/Student/old", same_as: null }];
  const list = { select: () => list, eq: () => list, order: () => list, then: (done: (r: unknown) => unknown) => Promise.resolve({ data: saved, error: null }).then(done) };
  vi.mocked(requireIdentitySession).mockResolvedValue({ client: { from: () => list }, user: { id: viewer.userId, identities: [{ provider: "github", identity_data: { user_name: "student", provider_id: "42" } }] } } as never);
  const named = (name: string, pushed_at: string, fork = false) => ({ ...repo, name, html_url: `https://github.com/student/${name}`, pushed_at, fork });
  vi.mocked(allPublicRepositories).mockResolvedValue([named("copy", "2026-12-20", true), named("old", "2024-01-01"), named("new", "2026-12-01"), named("transcendence", "2023-01-01")] as never);
  const { repositories } = await importChoices(viewer);
  expect(allPublicRepositories).toHaveBeenCalledWith("student", "42");
  expect(repositories.map(r => r.name)).toEqual(["transcendence", "new", "old", "copy"]);
  expect(repositories.map(r => [r.sameAs, r.added, r.fork])).toEqual([[owned, false, false], [null, false, false], [null, true, false], [null, false, true]]);
});
test("ARCH-44 a student removes only their own project, and never a 42 one", async () => {
  const filters: unknown[][] = []; let found: { id: string }[] = [{ id: owned }];
  const chain = { eq: (...f: unknown[]) => { filters.push(["eq", ...f]); return chain; }, neq: (...f: unknown[]) => { filters.push(["neq", ...f]); return chain; }, select: async () => ({ data: found, error: null }) };
  vi.mocked(importClient).mockReturnValue({ from: () => ({ delete: () => chain }) } as never);
  await removeProject(viewer, owned);
  expect(filters).toEqual([["eq", "user_id", viewer.userId], ["eq", "id", owned], ["neq", "source", "42"]]);
  found = [];
  await expect(removeProject(viewer, owned)).rejects.toMatchObject({ code: "not-found" });
  await expect(removeProject(viewer, "not-an-id")).rejects.toMatchObject({ code: "invalid" });
});

const chosenGithub = (ids: string[], rpc: unknown) => {
  const source = vi.fn(async () => ({ data: ids.map(external_id => ({ external_id })), error: null }));
  const owner = vi.fn(() => ({ eq: source }));
  vi.mocked(importClient).mockReturnValue({ rpc, from: () => ({ select: () => ({ eq: owner }) }) } as never);
  return { owner, source };
};

test("ARCH-15 a student who chose nothing gets nothing imported at sign-in", async () => {
  const rpc = vi.fn();
  const { owner, source } = chosenGithub([], rpc);
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId, identities: [
    { provider: "github", identity_data: { user_name: "student", provider_id: "42" } },
  ] } } as never);
  expect(await refreshGithubProjects(viewer)).toBe(0);
  expect(owner).toHaveBeenCalledWith("user_id", viewer.userId);
  expect(source).toHaveBeenCalledWith("source", "github");
  expect(allPublicRepositories).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});

test("A4 refresh binds the repository snapshot to the verified Supabase identity", async () => {
  const rpc = vi.fn().mockResolvedValue({ error:null });
  chosenGithub(["5"], rpc);
  vi.mocked(requireIdentitySession).mockResolvedValue({user:{id:viewer.userId,identities:[
    {provider:"github",identity_data:{user_name:"student",provider_id:"42"}},
  ]}} as never);
  vi.mocked(allPublicRepositories).mockResolvedValueOnce([repo, { ...repo, id: 6, name: "not-chosen" }]);
  expect(await refreshGithubProjects(viewer)).toBe(1);
  expect(allPublicRepositories).toHaveBeenCalledWith("student","42",undefined);
  expect(rpc).toHaveBeenCalledWith("sync_public_repositories",{
    owner_id:viewer.userId, github_id:"42",
    project_rows:[{externalId:"5",name:"fictional",url:"https://github.com/student/fictional"}],
  });
  // A team repository is not in the student's own list, so the sync must send it back or it would be archived.
  vi.mocked(importClient).mockReturnValue({ rpc, from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ error: null, data: [
    { external_id: "9", name: "team", url: "https://github.com/teammate/team" }, { external_id: "8", name: "deleted", url: "https://github.com/student/deleted" }] }) }) }) }) } as never);
  vi.mocked(allPublicRepositories).mockResolvedValueOnce([repo]);
  await refreshGithubProjects(viewer);
  expect(rpc.mock.lastCall![1].project_rows).toEqual([{ externalId: "9", name: "team", url: "https://github.com/teammate/team" }]);
  rpc.mockClear();
  vi.mocked(allPublicRepositories).mockRejectedValueOnce(new Error("rate limited"));
  await expect(refreshGithubProjects(viewer)).rejects.toThrow("rate limited");
  expect(rpc).not.toHaveBeenCalled();
});
