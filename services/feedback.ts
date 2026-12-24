// UX-96: a student's own feedback. Reviewers read it in services/admin-usage.ts, without its author.
import { z } from "zod";
import { AppError, type Viewer } from "@/lib/contracts";
import { feedbackKinds, feedbackStatus } from "@/lib/usage";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const keys = <T extends string>(of: Record<T, string>) => Object.keys(of) as [T, ...T[]];
const Input = z.object({ kind: z.enum(keys(feedbackKinds), "Choose what it is."), body: z.string().trim().min(5, "Write a few words more.").max(600, "Keep it under 600 letters.") });
export type MyFeedback = { id: string; kind: keyof typeof feedbackKinds; body: string; status: keyof typeof feedbackStatus; answer: string | null; created_at: string };

export async function sendFeedback(viewer: Viewer, raw: unknown) {
  const input = Input.safeParse(raw);
  if (!input.success) throw new AppError("invalid", input.error.issues[0].message);
  const { client } = await requireIdentitySession(viewer), { error } = await client.from("feedback").insert(input.data);
  if (error?.code === "RL001") throw new AppError("invalid", "You can send 5 a day. Try again tomorrow.");
  databaseFailure(error);
}
export async function myFeedback(viewer: Viewer): Promise<MyFeedback[]> {
  const { client } = await requireIdentitySession(viewer), { data, error } = await client.from("feedback").select("id,kind,body,status,answer,created_at").order("created_at", { ascending: false }).limit(50);
  databaseFailure(error);
  return data as MyFeedback[];
}
export async function deleteFeedback(viewer: Viewer, id: unknown) {
  const { client } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("feedback").delete().eq("id", z.uuid().parse(id))).error);
}
