"use client";
import { useState } from "react";
import { reviewCompanyAction } from "@/app/(app)/review/actions";
import { Button } from "@/components/ui/button";
import type { Company } from "@/lib/contracts";
import { similarCompanies } from "@/lib/experience";
import { companyRefusals } from "@/lib/offers";
import { CompanyFacts } from "./company-form";

type Waiting = Parameters<typeof CompanyFacts>[0]["facts"] & { id: string; name: string; is_mine: boolean };
/** One company to confirm, correct or refuse. A close name we already know is one tap away, so no copy is made. */
export function ReviewCompany({ company: c, known }: { company: Waiting; known: Company[] }) {
  const [name, setName] = useState(c.name), close = similarCompanies(name, known);
  return <div className="rounded-lg border p-5">
    <form action={reviewCompanyAction} className="grid gap-6">
      <input type="hidden" name="companyId" value={c.id} />
      <div><label>Company name{c.is_mine && " (added by you)"}<input name="name" list="known-companies" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" className="mt-1 block w-full rounded-md border bg-background p-3" /></label>
        {close.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm" role="status">Maybe a duplicate of {close.map((k) => <button key={k.id} type="button" className="min-h-11 underline" onClick={() => setName(k.name)}>{k.name}</button>)}</p>}</div>
      {c.website && <p><a href={c.website} target="_blank" rel="noreferrer" className="break-all text-primary underline">Open {c.website}</a></p>}
      <CompanyFacts name={name} facts={c} />
      <Button type="submit" name="decision" value="approve" className="h-11 w-fit px-4">Confirm</Button>
    </form>
    <form action={reviewCompanyAction} className="mt-5 flex flex-wrap items-end gap-3 border-t pt-4">
      <input type="hidden" name="companyId" value={c.id} />
      <label>Reason the student reads<select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3"><option value="" disabled>Choose a reason</option>{companyRefusals.map((r) => <option key={r}>{r}</option>)}</select></label>
      <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button>
    </form>
  </div>;
}
