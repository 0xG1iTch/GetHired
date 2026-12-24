"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveExperienceAction } from "@/app/(app)/experiences/actions";
import { forgetAnswers, keepAnswers, useKeptAnswers } from "@/components/keep-answers";
import { Button } from "@/components/ui/button";
import type { Company, Field } from "@/lib/contracts";
import type { CvJob } from "@/lib/cv-jobs";
import { fieldLabels, findCompany } from "@/lib/experience";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const check = "flex items-start gap-3 sm:col-span-2 [&_input]:mt-1";

/** `given` comes from the student's CV. They still check every answer and tick the confirmations themselves. */
export function ExperienceForm({ companies, thisYear, draftKey, given }: { companies: Company[]; thisYear: number; draftKey: string; given?: CvJob }) {
  const [state, action, pending] = useActionState(saveExperienceAction, null);
  const [name, setName] = useState(given?.company ?? "");
  const [field, setField] = useState<Field | "">(given?.field ?? "");
  const company = findCompany(name, companies);
  const form = useRef<HTMLFormElement>(null);
  useKeptAnswers(form, draftKey);
  useEffect(() => { if (state && form.current) keepAnswers(form.current, draftKey); }, [state, draftKey]); // refused: keep them again
  const typed = name.trim();

  return (
    // onSubmit instead of action: React clears a form after its action, and a refused save must keep the answers.
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        forgetAnswers(draftKey);
        startTransition(() => action(data));
      }}
      className="grid gap-6"
    >
        <div className="grid gap-5 rounded-lg border p-5 sm:grid-cols-2">
          <label>Company
            <input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name}
              onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <datalist id="known-companies">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <label>Your role
            <input name="roleTitle" required minLength={2} maxLength={100} defaultValue={given?.role} className={input} />
          </label>
          <label>Field
            <select name="field" required value={field} onChange={(e) => setField(e.target.value as Field)} className={input}>
              <option value="">Choose a field</option>
              {Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label>Internship or job
            <select name="engagement" required defaultValue={given?.engagement ?? "internship"} className={input}>
              <option value="internship">Internship</option>
              <option value="job">Job</option>
            </select>
          </label>
          <label>Year you started (about)
            <input name="year" type="number" required min={2018} max={thisYear} defaultValue={given ? given.year ?? "" : thisYear} className={input} />
          </label>
          <label className={check}><input type="checkbox" name="startedWork" required /> I confirm I started working there</label>
          <label className={check}><input type="checkbox" name="currentlyWorking" defaultChecked={given?.current} /> I still work there</label>
          {typed.length >= 2 && field && (
            // The key unticks the box when the company or field changes: a confirmation never carries over (UX-17).
            <label key={`${company?.id ?? typed}-${field}`} className={check}>
              <input type="checkbox" name="confirmedCompany" value={company?.id ?? "new"} required />
              <span>
                {company ? (
                  <>Yes, the company is <strong>{company.name}</strong>{company.isFictional && " (fictional demo company)"} and the field is {fieldLabels[field]}.</>
                ) : (
                  <>We don&apos;t know <strong className="break-words">{typed}</strong> yet. Add it as a new company, field {fieldLabels[field]}. Only you see it until it is reviewed.</>
                )}
              </span>
            </label>
          )}
          <p className="text-sm text-muted-foreground sm:col-span-2">Saved privately: other students can&apos;t see it, and it isn&apos;t counted unless you turn that on later in My experiences.</p>
          <Button type="submit" size="lg" className="h-11 w-fit px-5" disabled={pending}>{pending ? "Saving…" : "Save privately"}</Button>
          {state && <p role="alert" className="sm:col-span-2">{state.message}</p>}
        </div>
    </form>
  );
}
