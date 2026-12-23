// A4 / M3: authenticate first, then import the repositories the student chose, or manual work.
import { z } from "zod";
import { AppError, type Viewer } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { importClient } from "./identity/admin";
import { allPublicRepositories, getPublicRepository, listPublicRepositories, readRepositoryEvidence } from "@/sources/github";
type Account = { id: string; identities?: { provider: string; id?: string; identity_data?: Record<string, unknown> }[] };
function githubLogin(user: Account) {
  const login = user.identities?.find(i => i.provider === "github")?.identity_data?.user_name;
  if (typeof login !== "string" || !/^[a-zA-Z0-9-]+$/.test(login)) throw new AppError("forbidden", "Sign in with GitHub first.");
  return login;
}
// Refreshes only repositories the student already chose (ARCH-15); nothing else is stored.
// Only call with the verified Supabase user from the OAuth exchange or requireIdentitySession.
export async function syncGithubProjects(user: Account, token?: string) {
  const login = githubLogin(user);
  const identity = user.identities?.find(i => i.provider === "github");
  const ownerId = String(identity?.identity_data?.provider_id ?? identity?.identity_data?.sub ?? identity?.id);
  if (!/^\d+$/.test(ownerId)) throw new AppError("forbidden", "Sign in with GitHub again.");
  const admin = importClient();
  const chosen = await admin.from("projects").select("external_id").eq("user_id", user.id).eq("source", "github");
  databaseFailure(chosen.error);
  const ids = new Set((chosen.data ?? []).map(p => p.external_id as string));
  if (!ids.size) return 0;
  const repos = (await allPublicRepositories(login, ownerId, token)).filter(r => ids.has(String(r.id)));
  const { error } = await admin.rpc("sync_public_repositories", {
    owner_id: user.id, github_id: ownerId,
    project_rows: repos.map(r => ({ externalId:String(r.id), name:r.name, url:`https://github.com/${login}/${r.name}` })),
  });
  databaseFailure(error);
  return repos.length;
}
export async function refreshGithubProjects(viewer: Viewer) {
  const { user } = await requireIdentitySession(viewer);
  return syncGithubProjects(user);
}
export async function availableRepositories(viewer: Viewer, page = 1) {
  const { user } = await requireIdentitySession(viewer);
  if (!Number.isInteger(page) || page < 1 || page > 100) throw new AppError("invalid", "Invalid repository page.");
  return listPublicRepositories(githubLogin(user), page);
}
export async function importRepositories(viewer: Viewer, rawNames: string[]) {
  const { user } = await requireIdentitySession(viewer);
  const names = z.array(z.string().regex(/^[a-zA-Z0-9_.-]+$/).max(100)).min(1).max(10).parse(rawNames);
  const login = githubLogin(user);
  const repos = await Promise.all([...new Set(names)].map(name => getPublicRepository(login, name)));
  const { error } = await importClient().from("projects").upsert(repos.map(r => ({
    user_id: user.id, source: "github", external_id: String(r.id), name: r.name,
    url: `https://github.com/${login}/${r.name}`, archived: false,
  })), { onConflict: "user_id,source,external_id" });
  databaseFailure(error);
  return repos.length;
}
export async function addManualProject(viewer: Viewer, name: string) {
  const { user } = await requireIdentitySession(viewer);
  const parsed = z.string().trim().min(2).max(100).safeParse(name);
  if (!parsed.success) throw new AppError("invalid", "Enter a project name between 2 and 100 characters.");
  const { error } = await importClient().from("projects").insert({ user_id: user.id, source: "manual", name: parsed.data });
  databaseFailure(error);
}
export async function projectSourceForExtraction(viewer: Viewer, projectId: string) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("projects").select("id,name,url,source").eq("user_id", user.id).eq("id", projectId).maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("not-found", "Project not available.");
  if (data.source !== "github" || !data.url) throw new AppError("model-unavailable", "This project has no imported source files. Add your own skills by hand.");
  const login = githubLogin(user); const url = new URL(data.url);
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.origin !== "https://github.com" || parts.length !== 2 || parts[0].toLowerCase() !== login.toLowerCase()) throw new AppError("forbidden", "Project source is unavailable.");
  return { projectName: data.name as string, ...await readRepositoryEvidence(login, parts[1]) };
}
