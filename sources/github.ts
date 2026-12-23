// A4: public API only, fixed host, bounded reads. No provider token is needed or stored.
import { z } from "zod";
import { AppError } from "@/lib/contracts";
const Repo = z.object({ id: z.number().int().positive(), name: z.string(), full_name: z.string(),
  html_url: z.url(), private: z.boolean(), owner: z.object({ login: z.string(), id: z.number().int().positive().optional() }), default_branch: z.string() });
export type PublicRepo = z.infer<typeof Repo>;
const segment = (s: string) => encodeURIComponent(s);
async function read(path: string, signal = AbortSignal.timeout(10_000), token?: string) {
  const response = await fetch(`https://api.github.com${path}`, { cache: "no-store", redirect: "error",
    headers: { ...(token ? { Authorization: "Bearer " + token } : {}), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, signal });
  if (!response.ok) throw new AppError("provider-unavailable", "GitHub is unavailable or rate limited. Try again later.");
  const body = await response.text();
  if (body.length > 2_000_000) throw new AppError("provider-unavailable", "Repository response is too large.");
  return JSON.parse(body) as unknown;
}
// Fetch metadata only. Page on the original response size, before ownership filtering.
// Never commit a partial list if a later page fails or the shared deadline expires.
export async function allPublicRepositories(login: string, ownerId: string, token?: string) {
  const signal = AbortSignal.timeout(12_000);
  const repos = new Map<number, PublicRepo>();
  for (let page = 1; page <= 100; page++) {
    const path = `/users/${segment(login)}/repos?type=owner&sort=full_name&direction=asc&per_page=100&page=${page}`;
    const rows = z.array(Repo).max(100).parse(await read(path, signal, token));
    for (const repo of rows) {
      if (!repo.private && String(repo.owner.id) === ownerId &&
          repo.owner.login.toLowerCase() === login.toLowerCase()) repos.set(repo.id, repo);
    }
    if (rows.length < 100) return [...repos.values()];
  }
  throw new AppError("provider-unavailable", "GitHub import incomplete. Please retry.");
}
export async function listPublicRepositories(login: string, page = 1): Promise<PublicRepo[]> {
  const repos = z.array(Repo).parse(await read(`/users/${segment(login)}/repos?type=owner&sort=updated&per_page=30&page=${page}`));
  return repos.filter(r => !r.private && r.owner.login.toLowerCase() === login.toLowerCase());
}
export async function getPublicRepository(login: string, name: string) {
  const repo = Repo.parse(await read(`/repos/${segment(login)}/${segment(name)}`));
  if (repo.private || repo.owner.login.toLowerCase() !== login.toLowerCase()) throw new AppError("forbidden", "Choose one of your public repositories.");
  return repo;
}
export async function readRepositoryEvidence(login: string, name: string) {
  const repo = await getPublicRepository(login, name);
  const result = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string() })), truncated: z.boolean() })
    .parse(await read(`/repos/${segment(login)}/${segment(name)}/git/trees/${segment(repo.default_branch)}?recursive=1`));
  const files = result.tree.filter(f => f.type === "blob").map(f => f.path).slice(0, 300);
  // Only text actually read is eligible as model evidence; don't invent project files.
  const chosen = files.filter(f => /(^|\/)(readme[^/]*|dockerfile|makefile|package\.json)$|\.(c|cpp|h|ts|tsx|py|go|rs)$/i.test(f)).slice(0, 5);
  const excerpts: string[] = []; const knownFiles: string[] = [];
  for (const file of chosen) {
    const data = z.object({ type: z.literal("file"), encoding: z.literal("base64"), content: z.string(), size: z.number() })
      .parse(await read(`/repos/${segment(login)}/${segment(name)}/contents/${file.split("/").map(segment).join("/")}?ref=${segment(repo.default_branch)}`));
    if (data.size > 100_000) continue;
    knownFiles.push(file); excerpts.push(`${file}:\n${Buffer.from(data.content, "base64").toString("utf8").slice(0, 750)}`);
  }
  return { files: knownFiles, excerpt: excerpts.join("\n\n") };
}
