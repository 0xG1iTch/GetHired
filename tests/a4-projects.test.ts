import { beforeEach, expect, test, vi } from "vitest";
import { refreshGithubProjects, importRepositories, addManualProject, availableRepositories } from "@/services/projects";
import { requireIdentitySession } from "@/services/identity/session";
import { importClient } from "@/services/identity/admin";
import { allPublicRepositories, getPublicRepository, listPublicRepositories } from "@/sources/github";
import { viewer } from "@/fixtures/demo";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));
vi.mock("@/sources/github", () => ({ allPublicRepositories: vi.fn(), getPublicRepository: vi.fn(), listPublicRepositories: vi.fn() }));
const repo = { id: 5, name: "fictional", full_name: "student/fictional", html_url: "https://github.com/student/fictional", private: false, owner: { login: "student" }, default_branch: "main" };
const projects = new Map<string, unknown>();
const upsert = vi.fn(async (rows: Record<string, unknown>[], options: { onConflict: string }) => {
  expect(options.onConflict).toBe("user_id,source,external_id");
  for (const row of rows) projects.set(`${row.user_id}:${row.source}:${row.external_id}`, row);
  return { error: null };
});
const insert = vi.fn(async () => ({ error: null }));
beforeEach(() => {
  vi.clearAllMocks(); projects.clear();
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId, identities: [{ provider: "github", identity_data: { user_name: "student" } }] } } as never);
  vi.mocked(importClient).mockReturnValue({ from: () => ({ upsert, insert }) } as never);
  vi.mocked(getPublicRepository).mockResolvedValue(repo); vi.mocked(listPublicRepositories).mockResolvedValue([repo]);
});
test("A4 importing selected public repositories twice is idempotent and keeps other sources", async () => {
  projects.set(`${viewer.userId}:42:existing`, { source: "42" });
  await importRepositories(viewer, ["fictional", "fictional"]); await importRepositories(viewer, ["fictional"]);
  expect(projects.size).toBe(2);
  expect(getPublicRepository).toHaveBeenCalledTimes(2);
  expect([...projects.values()]).toContainEqual({ user_id: viewer.userId, source: "github", external_id: "5", name: "fictional", url: "https://github.com/student/fictional", archived: false });
});
test("A4 validates selection and doesn't persist partial results on provider failure", async () => {
  await expect(importRepositories(viewer, ["../private"])).rejects.toThrow();
  vi.mocked(getPublicRepository).mockRejectedValueOnce(new Error("offline"));
  await expect(importRepositories(viewer, ["fictional"])).rejects.toThrow();
  expect(upsert).not.toHaveBeenCalled();
});
test("A4 rechecks authentication before privileged access", async () => {
  vi.mocked(requireIdentitySession).mockRejectedValueOnce(new Error("forbidden"));
  await expect(importRepositories(viewer, ["fictional"])).rejects.toThrow("forbidden");
  expect(importClient).not.toHaveBeenCalled();
});
test("M3 manual projects require a name and are saved under the verified owner", async () => {
  await expect(addManualProject(viewer, "  ")).rejects.toMatchObject({ code: "invalid" });
  await addManualProject(viewer, " My project ");
  expect(insert).toHaveBeenCalledWith({ user_id: viewer.userId, source: "manual", name: "My project" });
});
test("A4 lists only the authenticated GitHub account with bounded pagination", async () => {
  await availableRepositories(viewer, 2);
  expect(listPublicRepositories).toHaveBeenCalledWith("student", 2);
  await expect(availableRepositories(viewer, 0)).rejects.toMatchObject({ code: "invalid" });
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
  vi.mocked(allPublicRepositories).mockRejectedValueOnce(new Error("rate limited"));
  await expect(refreshGithubProjects(viewer)).rejects.toThrow("rate limited");
  expect(rpc).toHaveBeenCalledTimes(1);
});
