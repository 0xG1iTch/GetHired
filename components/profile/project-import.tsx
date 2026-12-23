"use client";
import { useActionState } from "react";
import { importRepositoriesAction, addProjectAction } from "@/app/(app)/profile/import-actions";
import { Button } from "@/components/ui/button";
import type { PublicRepo } from "@/sources/github";
export function RepositoryPicker({ repos }: { repos: PublicRepo[] }) {
  const [state, action, pending] = useActionState(importRepositoriesAction, null);
  return <form action={action} className="grid gap-4">
    <p>Choose up to ten public repositories. Nothing is imported until you confirm.</p>
    <ul className="divide-y border-y">{repos.map(r => <li key={r.id} className="py-4">
      <label className="flex items-center gap-3"><input name="repository" type="checkbox" value={r.name} />{r.full_name}</label>
    </li>)}</ul>
    {!repos.length && <p>No public repositories on this page.</p>}
    <Button type="submit" disabled={pending || !repos.length}>{pending ? "Importing…" : "Import selected repositories"}</Button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
export function ManualProjectForm() {
  const [state, action, pending] = useActionState(addProjectAction, null);
  return <form action={action} className="my-6 grid gap-3 rounded-lg border p-5">
    <h2 className="text-xl font-semibold">Add a project by hand</h2>
    <label>Project name<input name="name" required minLength={2} maxLength={100} className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
    <Button className="w-fit" type="submit" disabled={pending}>{pending ? "Adding…" : "Add project"}</Button>
    {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
