"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { identity } from "@/services/identity";
import { disconnectIntra } from "@/services/identity/intra";
export async function disconnectIntraAction() {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await disconnectIntra(viewer);
  revalidatePath("/connections"); revalidatePath("/profile"); revalidatePath("/opportunities", "layout");
  redirect("/connections?intra=disconnected");
}
