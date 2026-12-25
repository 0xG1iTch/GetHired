// A4: public API only, fixed host, bounded reads. No provider token is needed or stored.
import { z } from "zod";
import { AppError } from "@/lib/contracts";
import { generatedPath } from "@/lib/skills";
const Repo = z.object({ id: z.number().int().positive(), name: z.string(), full_name: z.string(),
  html_url: z.url(), private: z.boolean(), owner: z.object({ login: z.string(), id: z.number().int().positive().optional() }), default_branch: z.string(),
  fork: z.boolean().optional(), pushed_at: z.string().nullish() });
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
/** The student's own repository, or a team repository GitHub lists them as a contributor of. */
export async function getPublicRepository(login: string, name: string, owner = login) {
  const repo = Repo.parse(await read(`/repos/${segment(owner)}/${segment(name)}`));
  if (repo.private || repo.owner.login.toLowerCase() !== owner.toLowerCase()) throw new AppError("forbidden", "Choose a public repository.");
  if (owner.toLowerCase() !== login.toLowerCase()) {
    const people = z.array(z.object({ login: z.string().optional() })).parse(await read(`/repos/${segment(owner)}/${segment(name)}/contributors?per_page=100`));
    if (!people.some(p => p.login?.toLowerCase() === login.toLowerCase())) throw new AppError("forbidden", `GitHub doesn't list you as a contributor of ${owner}/${name}. Commit with your GitHub email, or add the project by hand.`);
  }
  return repo;
}
const MAX_FILES = 8;
/** The files worth reading first: what the project depends on, how it runs, then its main code. */
export function filesToRead(paths: readonly string[], limit: number): string[] {
  const order = [/(^|\/)(package\.json|requirements[^/]*\.txt|pyproject\.toml|pom\.xml|build\.gradle(\.kts)?)$/, /(^|\/)(dockerfile|(docker-)?compose[^/]*\.ya?ml)$/i, /(^|\/)readme[^/]*$/i,
    /(^|\/)schema\.prisma$|\.sql$/, /(route|controller|server|service|auth|socket|main|app)[^/]*\.(c|cpp|hpp|ts|tsx|js|jsx|py|go|rs|java|kt|php|cs)$/i,
    /\.(c|cpp|hpp|h|ts|tsx|js|jsx|py|go|rs|java|kt|php|cs|dart)$/i, /(^|\/)makefile$/i];
  const depth = (path: string) => path.split("/").length;
  const own = paths.filter((path) => !generatedPath.test(path)).toSorted((a, b) => depth(a) - depth(b) || a.localeCompare(b));
  // At most two of a kind, so ten package files can't hide the code.
  return [...new Set(order.flatMap((pattern) => own.filter((path) => pattern.test(path)).slice(0, 2)))].slice(0, limit);
}
// File contents come from GitHub's raw host, which doesn't use up the API's hourly limit.
async function readFile(owner: string, name: string, path: string) {
  const response = await fetch(`https://raw.githubusercontent.com/${[owner, name, "HEAD", ...path.split("/")].map(segment).join("/")}`,
    { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!response?.ok || Number(response.headers.get("content-length") ?? 0) > 100_000) return null;
  const text = await response.text();
  return text.length > 100_000 ? null : text;
}
// One API call per repository. Requests carry no token, so a private repository is simply not found.
export async function readRepositoryEvidence(owner: string, name: string) {
  const result = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string() })), truncated: z.boolean() })
    .parse(await read(`/repos/${segment(owner)}/${segment(name)}/git/trees/HEAD?recursive=1`));
  const paths = result.tree.filter(f => f.type === "blob").map(f => f.path);
  // Only text actually read is eligible as model evidence; don't invent project files.
  const contents = await Promise.all(filesToRead(paths, MAX_FILES).map(async path => [path, await readFile(owner, name, path)] as const));
  const texts = Object.fromEntries(contents.filter((entry): entry is [string, string] => entry[1] !== null));
  return { files: Object.keys(texts), excerpt: Object.entries(texts).map(([file, text]) => `${file}:\n${text.slice(0, 2800)}`).join("\n\n"), paths, texts };
}
