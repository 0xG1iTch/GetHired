// A4 / M3: authenticate first, then import the repositories the student chose, or manual work.
import { z } from "zod";
import { AppError, Project as ProjectSchema, type Viewer } from "@/lib/contracts";
import { requireIdentitySession, databaseFailure } from "./identity/session";
import { importClient } from "./identity/admin";
import { allPublicRepositories, getPublicRepository, readRepositoryEvidence } from "@/sources/github";
import { groupProjects, projectKey, type ProjectRow } from "./project-skills";
type Account = { id: string; identities?: { provider: string; id?: string; identity_data?: Record<string, unknown> }[] };
function githubLogin(user: Account) {
  const login = user.identities?.find(i => i.provider === "github")?.identity_data?.user_name;
  if (typeof login !== "string" || !/^[a-zA-Z0-9-]+$/.test(login)) throw new AppError("forbidden", "Sign in with GitHub first.");
  return login;
}
function githubId(user: Account) {
  const identity = user.identities?.find(i => i.provider === "github");
  const id = String(identity?.identity_data?.provider_id ?? identity?.identity_data?.sub ?? identity?.id);
  if (!/^\d+$/.test(id)) throw new AppError("forbidden", "Sign in with GitHub again.");
  return id;
}
// Refreshes only repositories the student already chose (ARCH-15); nothing else is stored.
// Only call with the verified Supabase user from the OAuth exchange or requireIdentitySession.
export async function syncGithubProjects(user: Account, token?: string) {
  const login = githubLogin(user);
  const ownerId = githubId(user);
  const admin = importClient();
  const chosen = await admin.from("projects").select("external_id,name,url").eq("user_id", user.id).eq("source", "github");
  databaseFailure(chosen.error);
  const ids = new Set((chosen.data ?? []).map(p => p.external_id as string));
  if (!ids.size) return 0;
  const repos = (await allPublicRepositories(login, ownerId, token)).filter(r => ids.has(String(r.id)));
  // A team repository isn't in the student's own list. Send it back unchanged, or the sync would archive it.
  const team = (chosen.data ?? []).filter(p => typeof p.url === "string" && !p.url.toLowerCase().startsWith(`https://github.com/${login.toLowerCase()}/`));
  const { error } = await admin.rpc("sync_public_repositories", {
    owner_id: user.id, github_id: ownerId,
    project_rows: [...repos.map(r => ({ externalId:String(r.id), name:r.name, url:`https://github.com/${login}/${r.name}` })),
      ...team.filter(p => !repos.some(r => String(r.id) === p.external_id)).map(p => ({ externalId:p.external_id, name:p.name, url:p.url }))],
  });
  databaseFailure(error);
  return repos.length;
}
export async function refreshGithubProjects(viewer: Viewer) {
  const { user } = await requireIdentitySession(viewer);
  return syncGithubProjects(user);
}
/** Every project row of the student, linked ones included. Screens use the grouped list instead. */
export async function projectRows(viewer: Viewer): Promise<ProjectRow[]> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("projects").select("id,source,name,url,same_as").eq("user_id", user.id).order("created_at").order("id");
  databaseFailure(error);
  return (data ?? []).map(row => ({ ...ProjectSchema.parse(row), same_as: row.same_as ?? null }));
}
export type ImportChoices = { repositories: { name: string; added: boolean; fork: boolean; sameAs: string | null }[]; projects42: { id: string; name: string }[] };
/** The picker: all the student's repositories, likely 42 projects first, then the newest, copies of others' work last. The student decides. */
export async function importChoices(viewer: Viewer): Promise<ImportChoices> {
  const { user } = await requireIdentitySession(viewer);
  const [repos, rows] = await Promise.all([allPublicRepositories(githubLogin(user), githubId(user)), projectRows(viewer)]);
  const projects42 = groupProjects(rows.filter(row => row.source === "42")).projects.map(({ id, name }) => ({ id, name }));
  const newest = repos.toSorted((a, b) => (b.pushed_at ?? "").localeCompare(a.pushed_at ?? "") || a.name.localeCompare(b.name));
  const repositories = newest.map(({ name, html_url, fork }) => {
    const saved = rows.find(row => row.source === "github" && row.url?.toLowerCase() === html_url.toLowerCase());
    return { name, added: Boolean(saved), fork: Boolean(fork), sameAs: saved ? saved.same_as : projects42.find(p => projectKey(p.name) === projectKey(name))?.id ?? null };
  });
  const place = (r: (typeof repositories)[number]) => r.fork ? 2 : r.sameAs ? 0 : 1;
  return { projects42, repositories: repositories.toSorted((a, b) => place(a) - place(b)) };
}
/** Removes one repository or hand-added project and its skills. 42 projects come back with every sync, so they stay. */
export async function removeProject(viewer: Viewer, projectId: string): Promise<void> {
  const { user } = await requireIdentitySession(viewer);
  if (!z.uuid().safeParse(projectId).success) throw new AppError("invalid", "Invalid project.");
  const { data, error } = await importClient().from("projects").delete().eq("user_id", user.id).eq("id", projectId).neq("source", "42").select("id");
  databaseFailure(error);
  if (!data?.length) throw new AppError("not-found", "Project not available.");
}
const RepositoryPick = z.object({
  repository: z.string().max(140).regex(/^([a-zA-Z0-9-]+\/)?[a-zA-Z0-9_.-]+$/), // "name", or "owner/name" for a team repository
  sameAs: z.uuid().nullable(),
}).strict();
/** Saves the repositories the student chose and returns their project ids. */
export async function importRepositories(viewer: Viewer, raw: z.input<typeof RepositoryPick>[]): Promise<string[]> {
  const { client, user } = await requireIdentitySession(viewer);
  const parsed = z.array(RepositoryPick).min(1).max(10).safeParse(raw);
  if (!parsed.success) throw new AppError("invalid", "Choose between one and ten repositories.");
  const login = githubLogin(user);
  const picks = [...new Map(parsed.data.map(p => [p.repository.toLowerCase(), p])).values()];
  const linked = [...new Set(picks.flatMap(p => p.sameAs ?? []))];
  if (linked.length) {
    const own = await client.from("projects").select("id").eq("user_id", user.id).eq("source", "42").in("id", linked);
    databaseFailure(own.error);
    if (own.data?.length !== linked.length) throw new AppError("invalid", "That 42 project isn't in your list any more. Reload and choose again.");
  }
  const rows = await Promise.all(picks.map(async ({ repository, sameAs }) => {
    const [owner, name] = repository.includes("/") ? repository.split("/") : [login, repository];
    const repo = await getPublicRepository(login, name, owner);
    return { user_id: user.id, source: "github", external_id: String(repo.id), name: repo.name,
      url: `https://github.com/${owner}/${repo.name}`, archived: false, same_as: sameAs };
  }));
  const { data, error } = await importClient().from("projects").upsert(rows, { onConflict: "user_id,source,external_id" }).select("id");
  databaseFailure(error);
  return (data ?? []).map(row => row.id as string);
}
/** No name means skills learned outside any project: one shared entry per student. */
export async function addManualProject(viewer: Viewer, name: string | null): Promise<string> {
  const { user } = await requireIdentitySession(viewer);
  const parsed = z.string().trim().min(2).max(100).nullable().safeParse(name);
  if (!parsed.success) throw new AppError("invalid", "Enter a project name between 2 and 100 characters.");
  const table = importClient().from("projects");
  const { data, error } = await (parsed.data === null
    ? table.upsert({ user_id: user.id, source: "manual", external_id: "elsewhere", name: "Learned elsewhere" }, { onConflict: "user_id,source,external_id" })
    : table.insert({ user_id: user.id, source: "manual", name: parsed.data })).select("id").single();
  databaseFailure(error);
  return z.object({ id: z.string() }).parse(data).id;
}
export async function projectSourceForExtraction(viewer: Viewer, projectId: string) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("projects").select("id,name,url,source").eq("user_id", user.id).eq("id", projectId).maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("not-found", "Project not available.");
  if (data.source !== "github" || !data.url) throw new AppError("model-unavailable", "This project has no repository to read. Add your own skills by hand.");
  // Only the import writes this address, after checking the student owns or contributed to the repository.
  const url = new URL(data.url); const parts = url.pathname.split("/").filter(Boolean);
  if (url.origin !== "https://github.com" || parts.length !== 2) throw new AppError("forbidden", "Project source is unavailable.");
  return { projectName: data.name as string, ...await readRepositoryEvidence(parts[0], parts[1]) };
}
