"use server";
import { z } from "zod";
import { AppError } from "@/lib/contracts";
import type { WrittenProject } from "@/lib/cv-project";
import { knownSkills } from "@/lib/skills";
import { hasContact } from "@/lib/story";
import { writeForRecruiter } from "@/services/cv-project";
import { identity } from "@/services/identity";

const Input = z.object({
  projectId: z.string().min(1).max(100), target: z.string().trim().min(1).max(160), asks: z.array(z.string()).max(40).transform((all) => all.filter((one) => knownSkills.has(one)).slice(0, 12)),
  mine: z.string().trim().max(500).refine((v) => !hasContact(v)), french: z.boolean(),
});
export async function writeProjectAction(input: unknown): Promise<WrittenProject | { error: string }> {
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { error: "Your session ended. Sign in, then try again." };
    const parsed = Input.safeParse(input);
    if (!parsed.success) return { error: parsed.error.issues[0].path[0] === "mine" ? "Keep it under 500 characters, with no links, emails or phone numbers." : "Choose one of your projects first." };
    return await writeForRecruiter(viewer, parsed.data);
  } catch (e) { return { error: e instanceof AppError ? e.message : "That didn't work. Try again." }; }
}
