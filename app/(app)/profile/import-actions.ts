"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { suggestSkills } from "@/services/evidence";
import { identity } from "@/services/identity";
import { importRepositories, refreshGithubProjects } from "@/services/projects";
type State = { ok: boolean; message: string } | null;
export async function importRepositoriesAction(_state: State, form: FormData): Promise<State> {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in first." };
  const link = String(form.get("team") ?? "").trim();
  const team = link && link.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+?)(?:\.git)?\/?$/)?.[1];
  if (link && !team) return { ok: false, message: "Paste the repository's address, like https://github.com/owner/project." };
  const sameAs = (key: string) => String(form.get(`same:${key}`) ?? "") || null;
  const picks = form.getAll("repository").map(String).map(repository => ({ repository, sameAs: sameAs(repository) }));
  if (team) picks.push({ repository: team, sameAs: sameAs("team") });
  if (!picks.length) return { ok: false, message: "Tick at least one repository." };
  let next = "/settings/projects";
  try {
    const { usedAi, unread } = await suggestSkills(viewer, await importRepositories(viewer, picks));
    next = `/settings/projects?added=${picks.length}${usedAi ? "" : "&ai=off"}${unread.length ? `&unread=${unread.length}` : ""}`;
  } catch (e) { return { ok: false, message: e instanceof AppError ? e.message : "Could not import your repositories. Try again." }; }
  revalidatePath("/settings/projects"); revalidatePath("/agent");
  redirect(next);
}
export async function refreshGithubAction() {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in first." };
  try {
    const count = await refreshGithubProjects(viewer);
    revalidatePath("/settings/projects"); revalidatePath("/agent");
    return { ok: true, message: count ? `Refreshed ${count} of your chosen repositories.` : "Nothing to refresh. Choose your repositories first." };
  } catch (e) { return { ok: false, message: e instanceof AppError ? e.message : "Could not refresh GitHub. Your existing projects are safe." }; }
}
