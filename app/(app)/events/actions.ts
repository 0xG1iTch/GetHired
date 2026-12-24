"use server";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/contracts";
import { addEvent, eventFields, removeEvent, reviewEvent, saveInterests } from "@/services/events";
import { identity } from "@/services/identity";

export async function addEventAction(_previous: { message: string } | null, form: FormData) {
  let next = "/events?done=sent#yours";
  try {
    const viewer = await identity.getViewer();
    if (!viewer) return { message: "Your session ended. Sign in from another tab, then try again: your answers are still here." };
    const facts = eventFields(form), id = await addEvent(viewer, facts);
    if (form.get("intent") === "publish" && viewer.isReviewer) { await reviewEvent(viewer, id, facts); next = "/events?done=published"; }
  } catch (e) { return { message: e instanceof AppError ? e.message : "Could not save. Try again." }; }
  revalidatePath("/", "layout");
  redirect(next, RedirectType.replace); // Back skips the form that was just sent
}
export async function saveInterestsAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  await saveInterests(viewer, form.getAll("interests"));
  revalidatePath("/events");
  redirect("/events?done=interests");
}
export async function removeEventAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  let done = "removed";
  try { await removeEvent(viewer, form.get("eventId")); }
  catch (e) { if (!(e instanceof AppError && e.code === "not-found")) throw e; done = "gone"; }
  revalidatePath("/", "layout");
  redirect(`/events?done=${done}`);
}
/** On the Review page, and to take a published event down. */
export async function reviewEventAction(form: FormData) {
  const viewer = await identity.getViewer();
  if (!viewer) redirect("/sign-in");
  const approve = form.get("decision") === "approve";
  let result = approve ? "event-published" : "event-refused";
  try { await reviewEvent(viewer, form.get("eventId"), approve ? eventFields(form) : null, form.get("reason")); }
  catch (e) { if (!(e instanceof AppError && ["not-found", "invalid"].includes(e.code))) throw e; result = e.code === "invalid" ? "event-invalid" : "gone"; }
  revalidatePath("/", "layout");
  redirect(`/review?result=${result}`);
}
