"use server";
import { z } from "zod";
import { AppError } from "@/lib/contracts";
import type { SavedPlan } from "@/lib/plan";
import { hasContact } from "@/lib/story";
import { identity } from "@/services/identity";
import { personalPlan } from "@/services/plan";

const Input = z.object({
  roleId: z.string().min(1).max(60), projectId: z.string().min(1).max(100),
  wish: z.string().trim().max(200).refine((v) => !hasContact(v), "Remove links, emails, @names and phone numbers."),
  before: z.array(z.string().max(90)).max(12),
});
export async function planAction(_previous: unknown, form: FormData): Promise<SavedPlan | { error: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { error: "Your session ended. Sign in, then try again." };
    const input = Input.safeParse({ roleId: form.get("roleId"), projectId: form.get("projectId"), wish: form.get("wish") ?? "", before: form.getAll("before") });
    if (!input.success) return { error: input.error.issues[0].path[0] === "wish" ? "Keep it under 200 characters, with no links, emails or phone numbers." : "Choose one of your projects first." };
    return await personalPlan(viewer, input.data);
  } catch (e) { return { error: e instanceof AppError ? e.message : "That didn't work. Try again." }; }
}
