"use client";
import { startTransition, useActionState, useRef, useState } from "react";
import { X } from "lucide-react";
import { addOfferAction, readListingAction } from "@/app/(app)/opportunities/actions";
import { Button } from "@/components/ui/button";
import type { Company } from "@/lib/contracts";
import { fieldLabels, findCompany } from "@/lib/experience";
import { skillLabel } from "@/lib/skills";
import type { OfferDraft } from "@/services/read-listing";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const check = "flex items-start gap-3 sm:col-span-2 [&_input]:mt-1";
const empty: OfferDraft = { title: "", company: "", engagement: "", field: "", city: "", remote: false, requiredSkills: [], tasks: [], educationText: "", monthlyMad: "", startsOn: "", expiresOn: "" };

function Skills({ name, label, hint, skills, start }: { name: string; label: string; hint: string; skills: string[]; start: string[] }) {
  const [picked, setPicked] = useState(start), [typed, setTyped] = useState("");
  const find = (text: string) => skills.find((s) => !picked.includes(s) && [s, skillLabel(s).toLowerCase()].includes(text.trim().toLowerCase()));
  const add = (text: string) => { const found = find(text); if (found) { setPicked([...picked, found]); setTyped(""); } return Boolean(found); };
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend>{label}</legend>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <ul className="mt-2 flex flex-wrap gap-2 empty:hidden">{picked.map((s) => <li key={s}>
        <input type="hidden" name={name} value={s} />
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3" aria-label={`Remove ${skillLabel(s)}`} onClick={() => setPicked(picked.filter((p) => p !== s))}>{skillLabel(s)}<X size={14} aria-hidden="true" /></button>
      </li>)}</ul>
      <div className="mt-2 flex gap-2">
        <input aria-label={`Add to: ${label}`} list="known-skills" value={typed} autoComplete="off" placeholder="Type a skill, for example Docker" className="w-full min-w-0 rounded-md border bg-background p-3"
          onChange={(e) => { if (!add(e.target.value) || e.target.value.length < 3) setTyped(e.target.value); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(typed); } }} />
        <Button type="button" variant="outline" className="h-auto min-h-11 px-4" disabled={!find(typed)} onClick={() => add(typed)}>Add</Button>
      </div>
      {typed.trim().length > 2 && !skills.some((s) => skillLabel(s).toLowerCase().includes(typed.trim().toLowerCase())) && <p role="status" className="mt-1 text-sm">We don&apos;t compare “{typed.trim()}” yet, so leave it out. The original offer still has it.</p>}
    </fieldset>
  );
}

export function OfferForm({ companies, skills, reviewer }: { companies: Company[]; skills: string[]; reviewer: boolean }) {
  const [state, save, saving] = useActionState(addOfferAction, null);
  const [link, setLink] = useState(""), [text, setText] = useState("");
  const [draft, setDraft] = useState<OfferDraft | null>(null), [round, setRound] = useState(0);
  const [note, setNote] = useState<string | null>(null), [reading, setReading] = useState(false);
  const [name, setName] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const company = findCompany(name, companies), typed = name.trim();

  function open(next: OfferDraft, message: string | null) {
    setDraft(next); setName(next.company); setNote(message); setRound((r) => r + 1);
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: "start" }); });
  }
  async function read() {
    setReading(true);
    const result = await readListingAction(text).catch(() => ({ message: "We could not reach the server. Check your connection, or fill in the form yourself." }));
    setReading(false);
    if ("draft" in result) open(result.draft, result.note); else setNote(result.message);
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-5 rounded-lg border p-5" aria-labelledby="paste">
        <h2 id="paste" className="text-xl font-semibold">1. Paste the offer</h2>
        <label>Link to the offer
          <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={input} />
        </label>
        <label>Job description
          <textarea rows={8} maxLength={12000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Copy the whole text of the offer and paste it here." className={input} />
        </label>
        <p className="text-sm text-muted-foreground">The AI reads this text once to fill in the form. We never store it. Remove names, emails and phone numbers first.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" className="h-11 px-5" disabled={reading || text.trim().length < 80} onClick={read}>{reading ? "Reading the offer…" : "Read it with AI"}</Button>
          <Button type="button" variant="outline" className="h-11 px-5" disabled={reading} onClick={() => open(draft ?? empty, null)}>{draft ? "Go to the form" : "Fill it in myself"}</Button>
        </div>
        {reading && <p role="status">This takes a few seconds. You check everything before it is saved.</p>}
        {!draft && note && <p role="alert">{note}</p>}
      </section>

      {draft && <section aria-labelledby="check">
        <h2 id="check" ref={heading} tabIndex={-1} className="scroll-mt-5 text-xl font-semibold">2. Check the details</h2>
        {note && <p role="status" className="mt-1">{note}</p>}
        <datalist id="known-companies">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        <datalist id="known-skills">{skills.map((s) => <option key={s} value={skillLabel(s)} />)}</datalist>
        {/* onSubmit instead of action: React clears a form after its action, and a refused save must keep the answers. */}
        <form key={round} className="mt-4 grid gap-5 rounded-lg border p-5 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => save(data));
        }}>
          <label>Job title<input name="title" required minLength={3} maxLength={140} defaultValue={draft.title} className={input} /></label>
          <label>Company<input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
          <label>Internship or job
            <select name="engagement" required defaultValue={draft.engagement} className={input}><option value="" disabled>Choose one</option><option value="internship">Internship or PFE</option><option value="job">Job</option></select>
          </label>
          <label>Field
            <select name="field" required defaultValue={draft.field} className={input}><option value="" disabled>Choose a field</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </label>
          <label className="sm:col-span-2">Link to the offer<input name="applyUrl" type="url" required maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={input} /></label>
          <label>City <span className="text-muted-foreground">(optional)</span><input name="city" maxLength={80} defaultValue={draft.city} className={input} /></label>
          <label>Monthly pay in dirhams <span className="text-muted-foreground">(optional)</span><input name="monthlyMad" type="number" min={1} max={500000} defaultValue={draft.monthlyMad} className={input} /></label>
          <label>Starts <span className="text-muted-foreground">(optional)</span><input name="startsOn" type="date" defaultValue={draft.startsOn} className={input} /></label>
          <label>Closes <span className="text-muted-foreground">(optional)</span><input name="expiresOn" type="date" defaultValue={draft.expiresOn} className={input} /></label>
          <Skills name="requiredSkills" label="Skills it requires" hint="Your fit score compares these with your profile." skills={skills} start={draft.requiredSkills} />
          <Skills name="tasks" label="Work it describes" hint="What the person will do or use day to day." skills={skills} start={draft.tasks} />
          <label className="sm:col-span-2">Study condition <span className="text-muted-foreground">(optional)</span>
            <textarea name="educationText" rows={2} maxLength={300} defaultValue={draft.educationText} placeholder="Copy the sentence about a degree or year of study, if there is one." className={input} />
          </label>
          <label className={check}><input type="checkbox" name="remote" defaultChecked={draft.remote} /> I can do it remotely from Morocco</label>
          <label className={check}><input type="checkbox" name="inMorocco" required /> The job is in Morocco, or remote for people in Morocco</label>
          {typed.length >= 2 && <label key={company?.id ?? typed} className={check}>
            <input type="checkbox" name="confirmedCompany" value={company?.id ?? "new"} required />
            <span>{company ? <>Yes, the company is <strong>{company.name}</strong>.</> : <>We don&apos;t know <strong className="break-words">{typed}</strong> yet. Add it as a new company. Only you see it until a reviewer confirms the name.</>}</span>
          </label>}
          <div className="grid gap-3 border-t pt-5 sm:col-span-2">
            <h3 className="text-lg font-semibold">3. Who can see it?</h3>
            <p className="text-muted-foreground">You can track it at once either way. Sharing sends it to a reviewer first, and nobody sees that it came from you.</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" name="intent" value="private" className="h-11 px-5" disabled={saving}>{saving ? "Saving…" : "Save for me only"}</Button>
              <Button type="submit" name="intent" value="share" variant="outline" className="h-11 px-5" disabled={saving}>Share with 1337 students</Button>
              {reviewer && <Button type="submit" name="intent" value="publish" variant="outline" className="h-11 px-5" disabled={saving}>Publish now (reviewer)</Button>}
            </div>
            {state && <p role="alert">{state.message}</p>}
          </div>
        </form>
      </section>}
    </div>
  );
}
