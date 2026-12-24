"use client";
import { startTransition, useActionState, useRef, useState } from "react";
import { addOfferAction, readListingAction } from "@/app/(app)/opportunities/actions";
import { SkillChips, SkillFields, SkillPicker } from "@/components/profile/skill-picker";
import { Button } from "@/components/ui/button";
import type { Company } from "@/lib/contracts";
import { cities } from "@/lib/cities";
import { companyIn, fieldLabels, findCompany, similarCompanies } from "@/lib/experience";
import { roleById, roles } from "@/lib/roles";
import { knownSkills, skillsIn } from "@/lib/skills";
import type { OfferDraft } from "@/services/read-listing";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const check = "flex items-start gap-3 sm:col-span-2 [&_input]:mt-1";
const empty: OfferDraft = { title: "", company: "", engagement: "", field: "", role: "", city: "", remote: false, requiredSkills: [], otherSkills: [], tasks: [], educationText: "", monthlyMad: "", startsOn: "", expiresOn: "" };

/** Ticked skills, then ideas from the text and the role, then the full picker. */
function Skills({ name, own, label, hint, start, ideas }: { name: string; own?: string; label: string; hint: string; start: string[]; ideas: { title: string; skills: string[] }[] }) {
  const [on, setOn] = useState(() => new Set(start));
  const toggle = (skill: string, value: boolean) => setOn((now) => { const next = new Set(now); if (!value) next.delete(skill); else if (own || knownSkills.has(skill)) next.add(skill); return next; });
  return (
    <fieldset className="grid min-w-0 gap-3 rounded-lg border p-4 sm:col-span-2">
      <legend className="px-1 font-medium">{label}</legend>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <SkillFields on={on} known={name} custom={own ?? name} />
      {on.size > 0 && <SkillChips skills={[...on]} on={on} toggle={toggle} />}
      {ideas.map(({ title, skills }) => { const left = skills.filter((skill) => !on.has(skill)); return left.length > 0 && <div key={title} className="grid gap-2"><p className="text-sm">{title}</p><SkillChips skills={left} on={on} toggle={toggle} /></div>; })}
      <SkillPicker label="Add a skill" on={on} toggle={toggle} own={Boolean(own)} />
    </fieldset>
  );
}

export function OfferForm({ companies, reviewer }: { companies: Company[]; reviewer: boolean }) {
  const [state, save, saving] = useActionState(addOfferAction, null);
  const [link, setLink] = useState(""), [text, setText] = useState("");
  const [draft, setDraft] = useState<OfferDraft | null>(null), [round, setRound] = useState(0);
  const [note, setNote] = useState<string | null>(null), [reading, setReading] = useState(false);
  const [name, setName] = useState(""), [roleId, setRoleId] = useState(""), [title, setTitle] = useState(""), [field, setField] = useState<string>("");
  const heading = useRef<HTMLHeadingElement>(null);
  const company = findCompany(name, companies), typed = name.trim(), close = similarCompanies(name, companies), role = roleById(roleId);
  const inText = text.trim() ? skillsIn(text) : [];

  function open(next: OfferDraft, message: string | null) {
    const named = findCompany(next.company, companies) ?? (next.company ? undefined : companyIn(text, companies));
    setDraft(next); setName(named?.name ?? next.company); setRoleId(next.role); setTitle(next.title); setField(next.field); setNote(message); setRound((r) => r + 1);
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
        <datalist id="known-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        {/* onSubmit instead of action: React clears a form after its action, and a refused save must keep the answers. */}
        <form key={round} className="mt-4 grid gap-5 rounded-lg border p-5 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => save(data));
        }}>
          <label className="sm:col-span-2">Role <span className="text-muted-foreground">(fills in the field and suggests its usual skills)</span>
            <select value={roleId} onChange={(e) => { const next = roleById(e.target.value); setRoleId(e.target.value); if (next) { setField(next.field); if (!title.trim()) setTitle(next.title); } }} className={input}>
              <option value="">Not in this list</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
            {role && <span className="mt-1 block text-sm text-muted-foreground">{role.about}</span>}
          </label>
          <label>Job title on the offer<input name="title" required minLength={3} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} className={input} /></label>
          <div><label>Company<input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
            {close.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm" role="status">Do you mean {close.map((c) => <button key={c.id} type="button" className="min-h-11 underline" onClick={() => setName(c.name)}>{c.name}</button>)}</p>}</div>
          <label>Internship or job
            <select name="engagement" required defaultValue={draft.engagement} className={input}><option value="" disabled>Choose one</option><option value="internship">Internship or PFE</option><option value="job">Job</option></select>
          </label>
          <label>Field
            <select name="field" required value={field} onChange={(e) => setField(e.target.value)} className={input}><option value="" disabled>Choose a field</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </label>
          <label className="sm:col-span-2">Link to the offer<input name="applyUrl" type="url" required maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={input} /></label>
          <label>City <span className="text-muted-foreground">(optional)</span><input name="city" list="known-cities" maxLength={80} defaultValue={draft.city} autoComplete="off" className={input} /></label>
          <label>Monthly pay in dirhams <span className="text-muted-foreground">(optional)</span><input name="monthlyMad" type="number" min={1} max={500000} defaultValue={draft.monthlyMad} className={input} /></label>
          <label>Starts <span className="text-muted-foreground">(optional)</span><input name="startsOn" type="date" defaultValue={draft.startsOn} className={input} /></label>
          <label>Closes <span className="text-muted-foreground">(optional)</span><input name="expiresOn" type="date" defaultValue={draft.expiresOn} className={input} /></label>
          <Skills name="requiredSkills" own="otherSkills" label="Skills it requires" hint="Tick only what the offer names. Your fit score compares these with your profile." start={[...draft.requiredSkills, ...draft.otherSkills]}
            ideas={[{ title: "Also named in the text you pasted:", skills: inText }, ...(role ? [{ title: `Often asked for ${role.title.toLowerCase()} roles. Tick one only if the offer says it:`, skills: role.coreSkills }] : [])]} />
          <Skills name="tasks" label="Work it describes" hint="What the person will do or use day to day." start={draft.tasks} ideas={role ? [{ title: "Usual work in this role:", skills: role.tasks }] : []} />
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
