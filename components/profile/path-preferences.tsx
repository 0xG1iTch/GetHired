"use client";
import { useActionState } from "react";
import Link from "next/link";
import type { CareerPath } from "@/lib/contracts";
import type { PathPreferences } from "@/services/preferences";
import { savePathAction } from "@/app/(app)/paths/actions";
import { Button } from "@/components/ui/button";
import { CityPicker } from "./city-picker";
const field = "mt-1 block w-full rounded-md border bg-background p-3";
export function PathPreferencesForm({ paths, value }: { paths: readonly CareerPath[]; value: PathPreferences }) {
  const [state, action, pending] = useActionState(savePathAction, null);
  return <form action={action} className="grid gap-5 border-y py-6 sm:grid-cols-2">
    <h2 className="text-2xl font-semibold sm:col-span-2">Your search</h2>
    <label>Career path<select name="pathId" defaultValue={value.pathId ?? ""} className={field}>
      <option value="">Still exploring</option>{paths.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
    </select></label>
    <label>Looking for<select name="engagement" defaultValue={value.preferences.engagement} className={field}>
      <option value="internship">Internship</option><option value="job">Job</option>
    </select></label>
    <div className="min-w-0 sm:col-span-2"><CityPicker initial={value.preferences.cities} /></div>
    <label>Available from<input type="date" name="startFrom" defaultValue={value.preferences.startFrom ?? ""} className={field} /></label>
    <label>Preferred monthly pay (MAD)<input type="number" min="1" step="1" name="minMonthlyMad" defaultValue={value.preferences.minMonthlyMad ?? ""} className={field} /></label>
    <label>Highest completed degree (optional)
      <select name="qualification" defaultValue={value.qualification ?? "unknown"} className={field}>
        <option value="unknown">Prefer not to say</option>
        <option value="none">No bachelor’s or master’s degree</option>
        <option value="bachelor">Bachelor’s degree</option>
        <option value="master">Master’s degree or higher</option>
      </select>
      <span className="text-sm text-muted-foreground">Private. This doesn’t affect your rankings.</span>
    </label>
    <label className="flex items-center gap-2"><input type="checkbox" name="remoteOk" defaultChecked={value.preferences.remoteOk} /> Remote work is also OK</label>
    <p className="text-sm text-muted-foreground sm:col-span-2">Job or internship filters the list. Other preferences affect fit, so missing listing details may lower the score.</p>
    <Button disabled={pending} type="submit">{pending ? "Saving…" : "Save my choice"}</Button>
    <Link href="/agent" className="self-center text-primary underline">View my briefing</Link>
    {state && <p role={state.ok ? "status" : "alert"} className="sm:col-span-2">{state.message}</p>}
  </form>;
}
