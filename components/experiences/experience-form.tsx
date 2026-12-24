"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveExperienceAction } from "@/app/(app)/experiences/actions";
import { forgetAnswers, keepAnswers, useKeptAnswers } from "@/components/keep-answers";
import { Button } from "@/components/ui/button";
import type { Company, Field } from "@/lib/contracts";
import { applicationOutcomes, fieldLabels, findCompany, outcomeLabels, stages } from "@/lib/experience";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const choice = "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border p-3 has-checked:border-primary has-checked:bg-muted";
const check = "flex items-start gap-3 sm:col-span-2 [&_input]:mt-1";

export function ExperienceForm({ companies, thisYear, draftKey, forStory = false }: { companies: Company[]; thisYear: number; draftKey: string; forStory?: boolean }) {
  const [state, action, pending] = useActionState(saveExperienceAction, null);
  const [kind, setKind] = useState<"work" | "application" | null>(null);
  const [name, setName] = useState("");
  const [field, setField] = useState<Field | "">("");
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
      {forStory && <input type="hidden" name="next" value="story" />}
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-3 text-xl font-semibold">{forStory ? "What is your story about?" : "Did you work or apply somewhere?"}</legend>
        <label className={choice}>
          <input type="radio" name="kind" value="work" required onChange={() => setKind("work")} /> I work or worked there
        </label>
        <label className={choice}>
          <input type="radio" name="kind" value="application" onChange={() => setKind("application")} /> I applied or interviewed
        </label>
      </fieldset>

      {kind && (
        <div className="grid gap-5 rounded-lg border p-5 sm:grid-cols-2">
          <label>Company
            <input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name}
              onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <datalist id="known-companies">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <label>{kind === "work" ? "Your role" : "Role you applied for"}
            <input name="roleTitle" required minLength={2} maxLength={100} className={input} />
          </label>
          <label>Field
            <select name="field" required value={field} onChange={(e) => setField(e.target.value as Field)} className={input}>
              <option value="">Choose a field</option>
              {Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label>Internship or job
            <select name="engagement" required defaultValue="internship" className={input}>
              <option value="internship">Internship</option>
              <option value="job">Job</option>
            </select>
          </label>
          <label>{kind === "work" ? "Year you started (about)" : "Year"}
            <input name="year" type="number" required min={2018} max={thisYear} defaultValue={thisYear} className={input} />
          </label>
          {kind === "application" && (
            <>
              <label>How far did you get?
                <select name="stageReached" required defaultValue="" className={input}>
                  <option value="" disabled>Choose a stage</option>
                  {stages.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label>What happened?
                <select name="outcome" required defaultValue="" className={input}>
                  <option value="" disabled>Choose an outcome</option>
                  {applicationOutcomes.map((o) => <option key={o} value={o}>{outcomeLabels[o]}</option>)}
                </select>
              </label>
            </>
          )}
          {kind === "work" && (
            <>
              <label className={check}><input type="checkbox" name="startedWork" required /> I confirm I started working there</label>
              <label className={check}><input type="checkbox" name="currentlyWorking" /> I still work there</label>
            </>
          )}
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
          <p className="text-sm text-muted-foreground sm:col-span-2">{forStory
            ? "This part stays private. Nothing is published until you send the story on the next step and a reviewer approves it."
            : "Saved privately: other students can't see it, and it isn't counted unless you turn that on later in My experiences."}</p>
          <Button type="submit" size="lg" className="h-11 w-fit px-5" disabled={pending}>{pending ? "Saving…" : forStory ? "Next: write the story" : "Save privately"}</Button>
          {state && <p role="alert" className="sm:col-span-2">{state.message}</p>}
        </div>
      )}
    </form>
  );
}
