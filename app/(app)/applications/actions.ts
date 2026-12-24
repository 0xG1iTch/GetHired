"use server";
import { revalidatePath } from "next/cache";
import { offersToTell } from "@/services/application-story";
import { markNewsSeen } from "@/services/company-news";
import { recordChoice } from "../career-actions";
import { requireViewer } from "../viewer";

export type Tracked = { message: string; tell?: boolean };
/** Saves the status, then says whether the student could write down what they were asked (UX-88). The save stands even when that look-up fails. */
export async function trackOffer(_last: Tracked, form: FormData): Promise<Tracked> {
  const message = await recordChoice("", form);
  if (message !== "Saved") return { message };
  const jobId = form.get("jobId");
  return { message, tell: await offersToTell(await requireViewer()).then((offers) => offers.some((one) => one.jobId === jobId), () => false) };
}

export async function seenNews(_last: string, form: FormData): Promise<string> {
  const viewer = await requireViewer();
  try { await markNewsSeen(viewer, JSON.parse(String(form.get("seen")))); }
  catch { return "Could not save. Try again."; }
  revalidatePath("/applications"); revalidatePath("/agent");
  return "";
}
