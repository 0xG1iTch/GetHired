"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteAccount } from "@/services/account";
import { identity } from "@/services/identity";
import { disconnectIntra } from "@/services/identity/intra";
export async function disconnectIntraAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await disconnectIntra(viewer);
  revalidatePath("/connections"); revalidatePath("/settings/projects"); revalidatePath("/opportunities", "layout");
  revalidatePath("/settings", "layout");
  redirect(form.get("from") === "settings" ? "/settings/connections?intra=disconnected" : "/connections?intra=disconnected");
}
export async function deleteAccountAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  if (form.get("understood") !== "on") redirect("/settings/privacy");
  await deleteAccount(viewer);
  revalidatePath("/", "layout");
  redirect("/sign-in");
}
