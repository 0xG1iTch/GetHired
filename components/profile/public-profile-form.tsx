"use client";
import { startTransition, useActionState, useState } from "react";
import { savePublicProfileAction } from "@/app/(app)/profile/public-actions";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import type { ProfilePart, PublicProfileSettings } from "@/lib/public-profile";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
/** The student's switches. Nothing is shown until the profile is open and the part is ticked. */
export function PublicProfileForm({ saved, login, github }: { saved: PublicProfileSettings; login: string; github: string | null }) {
  const [state, action, pending] = useActionState(savePublicProfileAction, null);
  const [open, setOpen] = useState(saved.isOpen);
  const parts: [ProfilePart, string, string][] = [["42", "42 profile", login], ["linkedin", "LinkedIn", saved.linkedin ? "The link above" : "Add the link above first"], ["github", "GitHub", github ?? "Not connected"], ["website", "Website", saved.website ? "The link above" : "Add the link above first"],
    ["path", "What I look for", "Career path, internship or job, cities"], ["skills", "My skills", "Only the ones you confirmed"], ["stories", "My stories", "Only the ones under my name"], ["projects", "My projects", "Only the ones with a status"]];
  // onSubmit instead of action: React clears a form after its action, and a refused link must stay to be fixed.
  return <form className="grid max-w-2xl gap-6" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }}>
    <Choices legend="Can other students open your profile?">
      <Choice name="open" value="no" title="No, keep it closed" hint="Nobody but you sees anything." checked={!open} onChange={() => setOpen(false)} />
      <Choice name="open" value="yes" title="Yes, signed-in students" hint="They see only what you tick below." checked={open} onChange={() => setOpen(true)} />
    </Choices>
    <label>About you <span className="text-muted-foreground">(optional, one line)</span><input name="about" maxLength={160} defaultValue={saved.about ?? ""} placeholder="Second-year student, building web apps" className={input} /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>LinkedIn<input name="linkedin" inputMode="url" maxLength={400} defaultValue={saved.linkedin ?? ""} placeholder="linkedin.com/in/your-name" className={input} /></label>
      <label>Website or portfolio<input name="website" inputMode="url" maxLength={400} defaultValue={saved.website ?? ""} placeholder="your-site.com" className={input} /></label>
    </div>
    <p className="-mt-3 text-sm text-muted-foreground">We also put these links in your CV check and in the messages we draft for you.</p>
    <Choices small legend="What do they see?">{parts.map(([id, title, hint]) => <Choice key={id} type="checkbox" name="shows" value={id} title={title} hint={hint} defaultChecked={saved.shows.includes(id)} />)}</Choices>
    <div className="flex flex-wrap items-center gap-4"><Button type="submit" size="lg" className="h-11 px-5" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      {state && <p role={state.saved ? "status" : "alert"} className={state.saved ? "text-[var(--have)]" : "text-destructive"}>{state.message}</p>}</div>
  </form>;
}
