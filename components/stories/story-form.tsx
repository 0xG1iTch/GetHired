"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Briefcase, Ear, EyeOff, Lock, MessagesSquare, UserRound, UsersRound } from "lucide-react";
import { shareStoryAction } from "@/app/(app)/experiences/story-actions";
import { forgetAnswers, keepAnswers, useKeptAnswers } from "@/components/keep-answers";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import type { Company, Experience, Field } from "@/lib/contracts";
import { applicationOutcomes, fieldLabels, findCompany, outcomeLabels } from "@/lib/experience";
import { storyLength } from "@/lib/story";
import { gapsIn, helpFor } from "@/lib/story-help";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
/** The four ways to know something about a company. The first two are the author's own. */
export type What = "work" | "application" | "friend" | "heard";
const whats = [
  ["work", Briefcase, "I worked there", "An internship, a job or freelance work."],
  ["application", MessagesSquare, "I applied or interviewed", "Also when they said no."],
  ["friend", UsersRound, "A friend told me", "They told me themselves."],
  ["heard", Ear, "I heard it", "At an event, in a group, from someone."],
] as const;
type Given = { company: string; what?: What; role?: string; text?: string; year?: number | null; outcome?: (typeof applicationOutcomes)[number] };
type Start = { given?: Given; companies: Company[]; field: Field | null; engagement: Experience["engagement"]; thisYear: number };
type Sent = { experienceId: string; about: string; text: string; own: boolean };

/** One question at a time about what the text leaves out. An answer becomes a sentence the author can change. */
function StoryHelp({ text, own, add }: { text: string; own: boolean; add: (sentence: string) => void }) {
  const [skipped, setSkipped] = useState<string[]>([]), gap = text.trim().length < 15 ? undefined : gapsIn(text).find((one) => !skipped.includes(one));
  if (!gap) return null;
  const { question, answers } = helpFor(gap, own);
  return <div className="story-help" role="group" aria-label={question}><p><b>{question}</b> Readers ask this most. Tap to add it, or skip.</p>
    <div>{answers.map(({ label, adds }) => <button key={label} type="button" onClick={() => add(adds)}>{label}</button>)}
      <button type="button" data-skip="" onClick={() => setSkipped((all) => [...all, gap])}>Skip</button></div></div>;
}

/** The one place to tell something about a company, for the author alone or for other students. `start` for a new story, `sent` to change one. */
export function StoryForm({ login, hasProfile, draftKey, toProfile, start, sent }: { login: string | null; hasProfile: boolean; draftKey: string; toProfile?: boolean } & ({ start: Start; sent?: never } | { sent: Sent; start?: never })) {
  const [state, action, pending] = useActionState(shareStoryAction, null);
  const given = start?.given;
  const [name, setName] = useState(given?.company ?? ""), [what, setWhat] = useState<What | null>(given?.what ?? null), [who, setWho] = useState<string | null>(given?.outcome ? "me" : null); // notes from an application start private (UX-88)
  const [text, setText] = useState(sent?.text ?? given?.text ?? "");
  const [place, setPlace] = useState({ field: start?.field ?? "", engagement: start?.engagement ?? "internship", year: String(given?.year ?? start?.thisYear ?? "") });
  const form = useRef<HTMLFormElement>(null), box = useRef<HTMLTextAreaElement>(null);
  useKeptAnswers(form, draftKey);
  useEffect(() => { if (state && form.current) keepAnswers(form.current, draftKey); }, [state, draftKey]); // refused: keep them again
  const company = start && findCompany(name, start.companies), own = sent ? sent.own : what !== "friend" && what !== "heard";
  const optional = !sent && what === "work" && who === "me"; // a private place to remember can come without a text

  return (
    // onSubmit instead of action: React clears a form after its action, and a refused story must keep its text.
    <form ref={form} data-use="story" className="grid max-w-2xl gap-6" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      forgetAnswers(draftKey);
      startTransition(() => action(data));
    }}>
      {toProfile && <input type="hidden" name="next" value="profile" />}
      {sent ? <><input type="hidden" name="experienceId" value={sent.experienceId} /><p>{sent.about}</p></> : <>
        <Choices legend="What do you want to tell?">
          {/* Starting work is said in so many words, never guessed from an outcome (UX-16). */}
          {whats.map(([id, icon, title, hint]) => <Choice key={id} name="what" value={id} required icon={icon} title={title} hint={hint} checked={what === id} onChange={() => setWhat(id)} />)}
        </Choices>
        <div>
          <label>Company
            <input name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <datalist id="known-companies">{start.companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <input type="hidden" name="confirmedCompany" value={company?.id ?? "new"} />
          <p role="status" className="mt-1 text-sm text-muted-foreground">{name.trim().length < 2 ? "" : company ? `We know ${company.name}${company.isFictional ? ", a fictional demo company" : ""}.`
            : "We don't know this company yet, so only you see it until a reviewer checks it."}</p>
        </div>
        {what === "application" && <label>How did it end?
          <select name="outcome" required defaultValue={given?.outcome ?? ""} className={input}>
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
            <label>Year<input name="year" type="number" required min={2018} max={start.thisYear} defaultValue={given?.year ?? start.thisYear} className={input} /></label>
            {own ? <label className="sm:col-span-2">Role, if you want<input name="roleTitle" maxLength={100} defaultValue={given?.role} className={input} /></label>
              : <label className="sm:col-span-2">What part?<select name="about" defaultValue="work" className={input}><option value="work">Working there</option><option value="application">Applying or interviews</option></select></label>}
            {what === "work" && <label className="flex min-h-11 items-center gap-3 self-end"><input type="checkbox" name="currentlyWorking" className="size-5" />I still work there</label>}
          </div>
        </details>
      </>}
      <div>
        <label>{own ? "Your story" : what === "friend" ? "What your friend told you" : "What you heard"}{optional && <span className="text-muted-foreground"> (you can leave it empty)</span>}
          <textarea ref={box} name="story" required={!optional} minLength={2} maxLength={storyLength} rows={6} value={text} onChange={(e) => setText(e.target.value)} className={input}
            placeholder="A few lines are enough: how it went, what they asked, what you would tell a friend." />
        </label>
        <StoryHelp text={text} own={own} add={(sentence) => { setText((now) => `${now.trimEnd()}${/[.!?]$/.test(now.trimEnd()) ? " " : ". "}${sentence}`.slice(0, storyLength)); box.current?.focus(); }} />
        <p className="mt-2 text-sm text-muted-foreground">If you share it, readers see exactly this text. Leave out other people&apos;s names, links, and exact test questions.</p>
      </div>
      <Choices legend="Who can read it?">
        <Choice name="shown" value="me" required icon={Lock} title="Only me" hint="Your answer for the next interview." checked={who === "me"} onChange={() => setWho("me")} />
        <Choice name="shown" value="anonymous" icon={EyeOff} title="Students, without my name" hint="Someone who knows you could still guess." checked={who === "anonymous"} onChange={() => setWho("anonymous")} />
        <Choice name="shown" value="login" icon={UserRound} disabled={!login} title="Students, with my name" hint={!login ? "Connect your 42 account in Settings first." : hasProfile ? `${login} opens your profile, with only the links you show there.` : `They see ${login}. Open your profile in Settings to add your links.`} checked={who === "login"} onChange={() => setWho("login")} />
      </Choices>
      <div>
        <Button type="submit" size="lg" className="h-11 px-5" disabled={pending}>{pending ? "Saving…" : who && who !== "me" ? "Send it" : "Save it"}</Button>
        {who && <p className="mt-2 text-sm text-muted-foreground">{who === "me" ? "No reviewer and no other student can open it." : "A reviewer reads it before other students do."}</p>}
        {state && <p role="alert" className="mt-2">{state.message}</p>}
      </div>
    </form>
  );
}
