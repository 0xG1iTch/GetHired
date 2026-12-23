"use client";
import Link from "next/link";
import { startTransition, useActionState, useId, useState } from "react";
import { addCompanyAction } from "@/app/(app)/companies/actions";
import { CityPicker } from "@/components/profile/city-picker";
import { Button } from "@/components/ui/button";
import type { Company } from "@/lib/contracts";
import { findCompany, similarCompanies } from "@/lib/experience";
import { sectors } from "@/lib/offers";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const optional = <span className="text-muted-foreground">(optional)</span>;
type Facts = { website?: string | null; careers_url?: string | null; sector?: string | null; about?: string | null; cities?: string[] };

/** Everything but the name. Also used on the Review page, so a reviewer edits exactly what goes public. */
export function CompanyFacts({ facts = {} }: { facts?: Facts }) {
  const list = useId(); // several of these forms can be on the Review page
  return <>
    <label>Website {optional}<input name="website" type="url" maxLength={300} defaultValue={facts.website ?? ""} placeholder="https://" className={input} /></label>
    <label>Careers page {optional}<input name="careersUrl" type="url" maxLength={300} defaultValue={facts.careers_url ?? ""} placeholder="https://" className={input} /></label>
    <label>Sector {optional}<input name="sector" list={list} maxLength={40} defaultValue={facts.sector ?? ""} autoComplete="off" className={input} /></label>
    <datalist id={list}>{sectors.map((s) => <option key={s} value={s} />)}</datalist>
    <label>What it does, in one sentence {optional}<input name="about" minLength={5} maxLength={160} defaultValue={facts.about ?? ""} placeholder="Builds payment software for banks." className={input} /></label>
    <div className="min-w-0 sm:col-span-2"><CityPicker initial={facts.cities ?? []} label="Where does it recruit in Morocco?" empty="No city chosen yet. Leave it empty if you don't know." /></div>
  </>;
}

export function CompanyForm({ companies, detailed, start, reviewer }: { companies: Company[]; detailed: string[]; start: string; reviewer: boolean }) {
  const [state, save, saving] = useActionState(addCompanyAction, null);
  const [name, setName] = useState(start);
  const known = findCompany(name, companies), close = similarCompanies(name, companies);
  const full = known && detailed.includes(known.id); // we already have its facts
  const page = (id: string) => `/companies/${encodeURIComponent(id)}`;
  return (
    // onSubmit instead of action: React clears a form after its action, and a refused save must keep the answers.
    <form className="grid gap-5 rounded-lg border p-5 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => save(data));
    }}>
      <div className="sm:col-span-2">
        <label>Company name<input name="name" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
        <div role="status" className="mt-2 text-sm empty:hidden">
          {full && <p>We already have {known.name}. <Link href={page(known.id)} className="text-primary underline">Open its page</Link></p>}
          {known && !full && <p>We only know the name of {known.name}. Tell us more and everyone can use it.</p>}
          {close.length > 0 && <p>Is it one of these? {close.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link href={page(c.id)} className="text-primary underline">{c.name}</Link></span>)}</p>}
        </div>
      </div>
      <CompanyFacts />
      <div className="grid gap-3 border-t pt-5 sm:col-span-2">
        <p className="text-muted-foreground">You can use it at once in your offers and experiences. A reviewer checks it before other students see it, and nobody sees that it came from you.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className="h-11 px-5" disabled={saving || Boolean(full)}>{saving ? "Saving…" : "Send for review"}</Button>
          {reviewer && <Button type="submit" name="intent" value="publish" variant="outline" className="h-11 px-5" disabled={saving || Boolean(full)}>Publish now (reviewer)</Button>}
        </div>
        {state && <p role="alert">{state.message}</p>}
      </div>
    </form>
  );
}
