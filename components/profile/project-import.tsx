"use client";
import { useActionState } from "react";
import { refreshGithubAction, addProjectAction } from "@/app/(app)/profile/import-actions";
import { Button } from "@/components/ui/button";
export function RefreshGithub() {
  const [state, action, pending] = useActionState(refreshGithubAction, null);
  return <form action={action}>
    <button type="submit" className="text-primary underline" disabled={pending}>
      {pending ? "Refreshing…" : "Refresh public GitHub repositories"}
    </button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
export function ManualProjectForm() {
  const [state, action, pending] = useActionState(addProjectAction, null);
  return <form action={action} className="my-6 grid gap-3 rounded-lg border p-5">
    <h2 className="text-xl font-semibold">Missing a project?</h2>
    <p>Add work that isn’t on your public GitHub or 42cursus, such as a private or personal project.</p>
    <label>Project name<input name="name" required minLength={2} maxLength={100} className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
    <Button className="w-fit" type="submit" disabled={pending}>{pending ? "Adding…" : "Add project"}</Button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
