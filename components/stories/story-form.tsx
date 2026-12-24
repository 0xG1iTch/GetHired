"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { shareStoryAction } from "@/app/(app)/experiences/story-actions";
import { forgetAnswers, keepAnswers, useKeptAnswers } from "@/components/keep-answers";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import type { Company, Experience, Field } from "@/lib/contracts";
import { applicationOutcomes, fieldLabels, findCompany, outcomeLabels } from "@/lib/experience";
import { storyLength } from "@/lib/story";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
type Start = { companies: Company[]; field: Field | null; engagement: Experience["engagement"]; thisYear: number };
type Sent = { experienceId: string; about: string; text: string };

/** One text, public or anonymous. `start` for a new story, `sent` to change one. */
export function StoryForm({ login, draftKey, start, sent }: { login: string | null; draftKey: string } & ({ start: Start; sent?: never } | { sent: Sent; start?: never })) {
  const [state, action, pending] = useActionState(shareStoryAction, null);
  const [name, setName] = useState(""), [applied, setApplied] = useState(false);
  const [place, setPlace] = useState({ field: start?.field ?? "", engagement: start?.engagement ?? "internship", year: String(start?.thisYear ?? "") });
  const form = useRef<HTMLFormElement>(null);
  useKeptAnswers(form, draftKey);
  useEffect(() => { if (state && form.current) keepAnswers(form.current, draftKey); }, [state, draftKey]); // refused: keep them again
  const company = start && findCompany(name, start.companies);

  return (
    // onSubmit instead of action: React clears a form after its action, and a refused story must keep its text.
    <form ref={form} className="grid max-w-2xl gap-6" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      forgetAnswers(draftKey);
      startTransition(() => action(data));
    }}>
      {sent ? <><input type="hidden" name="experienceId" value={sent.experienceId} /><p>{sent.about}</p></> : <>
        <div>
          <label>Company
            <input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <datalist id="known-companies">{start.companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <input type="hidden" name="confirmedCompany" value={company?.id ?? "new"} />
          <p role="status" className="mt-1 text-sm text-muted-foreground">{name.trim().length < 2 ? "" : company ? `Your story goes on the page of ${company.name}${company.isFictional ? ", a fictional demo company" : ""}.`
            : "We don't know this company yet. A reviewer checks it with your story."}</p>
        </div>
        <Choices legend="What happened there?">
          {/* Starting work is said in so many words, never guessed from an outcome (UX-16). */}
          <Choice name="kind" value="work" required title="I started work there" onChange={() => setApplied(false)} />
          <Choice name="kind" value="application" title="I applied or interviewed" onChange={() => setApplied(true)} />
        </Choices>
        {applied && <label>How did it end?
          <select name="outcome" required defaultValue="" className={input}>
            <option value="" disabled>Choose one</option>
            {applicationOutcomes.map((o) => <option key={o} value={o}>{outcomeLabels[o]}</option>)}
          </select>
        </label>}
        <details open={!start.field}>
          <summary className="w-fit cursor-pointer py-2">{place.field ? fieldLabels[place.field as Field] : "Choose a field"}, {place.engagement}, {place.year} <span className="underline">Change</span></summary>
          <div className="mt-2 grid gap-4 sm:grid-cols-3" onChange={(e) => { const { name, value } = e.target as HTMLInputElement; setPlace((p) => ({ ...p, [name]: value })); }}>
            <label>Field<select name="field" required defaultValue={start.field ?? ""} className={input}>
              <option value="" disabled>Choose a field</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <label>Type<select name="engagement" defaultValue={start.engagement} className={input}><option value="internship">Internship</option><option value="job">Job</option></select></label>
            <label>Year<input name="year" type="number" required min={2018} max={start.thisYear} defaultValue={start.thisYear} className={input} /></label>
          </div>
        </details>
      </>}
      <div>
        <label>Your story
          <textarea name="story" required minLength={2} maxLength={storyLength} rows={7} defaultValue={sent?.text} className={input}
            placeholder="How you got in or applied, what they asked, what you would tell a friend." />
        </label>
        <p className="mt-1 text-sm text-muted-foreground">Readers see exactly this text. Leave out other people&apos;s names, links, and exact test questions.</p>
      </div>
      <Choices legend="Who does it come from?">
        <Choice name="shown" value="login" required disabled={!login} title={login ? `Public, as ${login}` : "Public"} hint={login ? "Students see your 42 login." : "Connect your 42 account in Settings first."} />
        <Choice name="shown" value="anonymous" title="Anonymous" hint="No name. Someone who knows you could still guess." />
      </Choices>
      <div>
        <Button type="submit" size="lg" className="h-11 px-5" disabled={pending}>{pending ? "Sending…" : "Share my story"}</Button>
        <p className="mt-2 text-sm text-muted-foreground">A reviewer reads it before other students do.</p>
        {state && <p role="alert" className="mt-2">{state.message}</p>}
      </div>
    </form>
  );
}
