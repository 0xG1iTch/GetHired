"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { feedbackKinds } from "@/lib/usage";
import { sendFeedbackAction } from "./actions";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
export function FeedbackForm() {
  // React empties a form after its action, so what was refused is put back.
  const [state, action, pending] = useActionState(async (_: unknown, form: FormData) => ({ ...(await sendFeedbackAction(null, form)), kind: String(form.get("kind") ?? ""), body: String(form.get("body") ?? "") }), null);
  const kept = state && !state.sent ? state : null;
  return <form action={action} data-use="feedback" key={state?.sent ? "sent" : "writing"} className="grid max-w-xl gap-4">
    <label>What is it?<select name="kind" required defaultValue={kept?.kind ?? ""} className={input}><option value="" disabled>Choose one</option>{Object.entries(feedbackKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    <label>Tell us<textarea name="body" required minLength={5} maxLength={600} rows={5} defaultValue={kept?.body} className={input} /></label>
    <p className="text-sm text-muted-foreground">Our reviewers read it, also with their AI assistant. They don&apos;t see who wrote it, so leave out names and private details.</p>
    <Button type="submit" className="h-11 w-fit px-5" disabled={pending}>{pending ? "Sending…" : "Send"}</Button>
    {state && <p role={state.sent ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
