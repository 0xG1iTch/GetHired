"use server";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/contracts";
import { identity } from "@/services/identity";
import { addManualProject, importRepositories } from "@/services/projects";
type State = { ok: boolean; message: string } | null;
export async function importRepositoriesAction(_state: State, form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in first." };
  try {
    const count = await importRepositories(viewer, form.getAll("repository").map(String));
    revalidatePath("/profile");
    return { ok: true, message: `Imported ${count} public repositories. Review and confirm your own contributions on your profile.` };
  } catch (e) { return { ok: false, message: e instanceof AppError ? e.message : "Select up to ten repositories and try again." }; }
}
export async function addProjectAction(_state: State, form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) return { ok: false, message: "Sign in first." };
  try {
    await addManualProject(viewer, String(form.get("name") ?? "")); revalidatePath("/profile");
    return { ok: true, message: "Project added. You can now describe your skills below." };
  } catch (e) { return { ok: false, message: e instanceof AppError ? e.message : "Could not add the project. Try again." }; }
}
