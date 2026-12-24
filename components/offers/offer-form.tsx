"use client";
import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { BriefcaseBusiness, CircleAlert, Globe, GraduationCap, House, Mail, MapPin, Plane } from "lucide-react";
import { addOfferAction, readListingAction } from "@/app/(app)/opportunities/actions";
import { CompanyLogo } from "@/components/companies/logo";
import { PictureText } from "@/components/ocr/picture-text";
import { SkillChips, SkillFields, SkillPicker } from "@/components/profile/skill-picker";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { emailLink, isEmail, isSharedMailbox } from "@/lib/apply";
import type { Company } from "@/lib/contracts";
import { cities } from "@/lib/cities";
import { similarOffers, type OfferKey } from "@/lib/duplicates";
import { companyIn, fieldLabels, findCompany, similarCompanies } from "@/lib/experience";
import { isShortLink, type Missing } from "@/lib/listing";
import { isTechOffer, notTech } from "@/lib/offers";
import { addText } from "@/lib/picture-text";
import { roleById, roles } from "@/lib/roles";
import { knownSkills, skillsIn } from "@/lib/skills";
import type { OfferDraft, ReadResult } from "@/services/read-listing";
import { NotAnOffer } from "./not-an-offer";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const optional = <span className="font-normal text-muted-foreground">(optional)</span>;
const empty: OfferDraft = { title: "", company: "", engagement: "", field: "", role: "", city: "", remote: false, requiredSkills: [], otherSkills: [], preferredSkills: [], tasks: [], educationText: "", monthlyMad: "", minYears: "", startsOn: "", expiresOn: "", link: "", email: "" };
const jumps: Record<Missing["field"], [string, string]> = { applyUrl: ["how", "How to apply"], companyName: ["company", "The company"], title: ["title", "The job title"], engagement: ["type", "Internship or job"], city: ["where", "The city"], requiredSkills: ["skills", "The skills"] };
const years = [["", "Not said, or none"], ["1", "1 year"], ["2", "2 years"], ["3", "3 or 4 years"], ["5", "5 years or more"]] as const;
const nearest = (asked: string) => !asked ? "" : Number(asked) >= 5 ? "5" : Number(asked) >= 3 ? "3" : asked;

/** Ticked skills, then ideas from the text and the role, then the full picker. */
function Skills({ id, name, own, label, hint, start, ideas, onChange }: { id?: string; name: string; own?: string; label: string; hint: string; start: string[]; ideas: { title: string; skills: string[] }[]; onChange?: (skills: string[]) => void }) {
  const [on, setOn] = useState(() => new Set(start));
  const toggle = (skill: string, value: boolean) => { const next = new Set(on); if (!value) next.delete(skill); else if (own || knownSkills.has(skill)) next.add(skill); setOn(next); onChange?.([...next]); };
  return (
    <fieldset id={id} tabIndex={-1} className="grid min-w-0 scroll-mt-5 gap-3 rounded-lg border p-4">
      <legend className="px-1 font-medium">{label}</legend>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <SkillFields on={on} known={name} custom={own ?? name} />
      {on.size > 0 && <SkillChips skills={[...on]} on={on} toggle={toggle} />}
      {ideas.map(({ title, skills }) => { const left = skills.filter((skill) => !on.has(skill)); return left.length > 0 && <div key={title} className="grid gap-2"><p className="text-sm">{title}</p><SkillChips skills={left} on={on} toggle={toggle} /></div>; })}
      <SkillPicker label="Add a skill" on={on} toggle={toggle} own={Boolean(own)} />
    </fieldset>
  );
}

type Known = OfferKey & { id: string };
type Place = "" | "morocco" | "remote" | "abroad";
export function OfferForm({ companies, offers, logos, reviewer, start = "" }: { companies: Company[]; offers: Known[]; logos: Record<string, string>; reviewer: boolean; start?: string }) {
  const [state, save, saving] = useActionState(addOfferAction, null);
  const [link, setLink] = useState(start), [text, setText] = useState("");
  const [draft, setDraft] = useState<OfferDraft | null>(null), [round, setRound] = useState(0), [other, setOther] = useState<ReadResult | null>(null), [missing, setMissing] = useState<Missing[]>([]);
  const [note, setNote] = useState<string | null>(null), [reading, setReading] = useState(false);
  const [name, setName] = useState(""), [roleId, setRoleId] = useState(""), [title, setTitle] = useState(""), [field, setField] = useState<string>("");
  const [type, setType] = useState<string>(""), [place, setPlace] = useState<Place>(""), [city, setCity] = useState(""), [way, setWay] = useState<"web" | "email">("web"), [mail, setMail] = useState(""), [subject, setSubject] = useState(""), [skills, setSkills] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const company = findCompany(name, companies), typed = name.trim(), close = similarCompanies(name, companies), role = roleById(roleId);
  const inText = text.trim() ? skillsIn(text) : [];
  const applyUrl = way === "email" ? (isEmail(mail.trim()) ? emailLink(mail, subject.trim() || `Candidature : ${title}`) : "") : link.trim();
  const twins = draft && title.trim() ? similarOffers({ id: null, title, companyId: company?.id ?? null, city: city || null, engagement: type, applyUrl: applyUrl || "https://unknown.invalid" }, offers) : [];
  const tech = !draft || !title.trim() || isTechOffer({ title, field: (field || "backend") as never, requiredSkills: skills, tasks: [] });
  const done: Record<Missing["field"], boolean> = { applyUrl: !!applyUrl, companyName: typed.length > 1, title: title.trim().length > 2, engagement: !!type, city: !!city || place === "remote", requiredSkills: skills.length > 0 };
  const left = missing.filter((m) => !done[m.field]);

  const show = () => requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: "start" }); });
  function open(next: OfferDraft, message: string | null, gaps: Missing[] = []) {
    const named = findCompany(next.company, companies) ?? (next.company ? undefined : companyIn(text, companies));
    setDraft(next); setName(named?.name ?? next.company); setRoleId(next.role); setTitle(next.title); setField(next.field); setType(next.engagement); setCity(next.city);
    setPlace(next.remote ? "remote" : next.city ? "morocco" : ""); setSkills([...next.requiredSkills, ...next.otherSkills]); setMissing(gaps);
    if (!link.trim() && next.link) setLink(next.link);
    if (next.email) { setMail(next.email); setWay(next.link || link.trim() ? "web" : "email"); }
    setOther(null); setNote(message); setRound((r) => r + 1); show();
  }
  async function read(what = text, anyway = false) {
    setReading(true); setNote(null);
    const result = await readListingAction(what, anyway).catch(() => ({ message: "We could not reach the server. Check your connection, or fill in the form yourself." }));
    setReading(false);
    if ("message" in result) { setNote(result.message); return; }
    if (result.kind === "offer") open(result.draft, result.note, result.missing); else { setDraft(null); setOther(result); }
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-5 rounded-lg border p-5" aria-labelledby="paste">
        <h2 id="paste" className="text-xl font-semibold">1. Paste the offer</h2>
        <PictureText onText={(more) => { setText((now) => addText(now, more)); setOther(null); }}>
          <label>The whole text
            <textarea rows={8} maxLength={12000} value={text} onChange={(e) => { setText(e.target.value); setOther(null); }} placeholder="From LinkedIn, Indeed, a WhatsApp group, a company's site…" className={input} />
          </label>
        </PictureText>
        <p className="text-sm text-muted-foreground">The AI reads the text once to fill in the form. We never store it, and we take emails and phone numbers out before it is sent.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" className="h-11 px-5" disabled={reading || text.trim().length < 80} onClick={() => read()}>{reading ? "Reading the offer…" : "Read it with AI"}</Button>
          <Button type="button" variant="outline" className="h-11 px-5" disabled={reading} onClick={() => open(draft ?? empty, null)}>{draft ? "Go to the form" : "Fill it in myself"}</Button>
        </div>
        {reading && <p role="status">This takes a few seconds. You check everything before it is saved.</p>}
        {!draft && note && <p role="alert">{note}</p>}
        {other && <NotAnOffer result={other} text={text} busy={reading} onRead={(part) => read(part, true)} />}
      </section>

      {draft && <section aria-labelledby="check">
        <h2 id="check" ref={heading} tabIndex={-1} className="scroll-mt-5 text-xl font-semibold">2. Check the details</h2>
        {note && <p role="status" className="mt-1">{note}</p>}
        {left.length > 0 && <div className="missing mt-4" role="status"><p className="font-semibold">{left.some((m) => m.needed) ? "The text leaves some things out" : "It would help to know"}</p>
          <ul className="grid gap-2">{left.map((m) => <li key={m.field}><CircleAlert size={18} aria-hidden="true" /><span><a href={`#${jumps[m.field][0]}`}>{jumps[m.field][1]}</a>{!m.needed && " (optional)"}. {m.text}</span></li>)}</ul></div>}
        <datalist id="known-companies">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        <datalist id="known-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        {/* onSubmit instead of action: React clears a form after its action, and a refused save must keep the answers. */}
        <form key={round} className="mt-4 grid gap-6 rounded-lg border p-5" onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => save(data));
        }}>
          <div className="preview" aria-label="Preview"><CompanyLogo name={typed || "?"} logo={company && logos[company.id]} /><div className="min-w-0"><strong>{title.trim() || "Job title"}</strong>
            <p>{[typed || "Company", place === "remote" ? "Remote from Morocco" : city || (place === "abroad" ? "Another country" : "Morocco"), type && (type === "internship" ? "Internship" : "Job")].filter(Boolean).join(" · ")}</p></div></div>

          <Choices id="type" legend="What is it?">
            <Choice name="engagement" value="internship" icon={GraduationCap} title="Internship or PFE" required checked={type === "internship"} onChange={() => setType("internship")} />
            <Choice name="engagement" value="job" icon={BriefcaseBusiness} title="Job" hint="CDI, CDD or freelance" checked={type === "job"} onChange={() => setType("job")} />
          </Choices>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>Closest role {optional}
              <select value={roleId} onChange={(e) => { const next = roleById(e.target.value); setRoleId(e.target.value); if (next) { setField(next.field); if (!title.trim()) setTitle(next.title); } }} className={input}>
                <option value="">Not in this list</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
              <span className="mt-1 block text-sm font-normal text-muted-foreground">{role ? role.about : "Choose one to see the skills it often asks for. Then tick only what your offer names."}</span>
            </label>
            <label>Field
              <select name="field" required value={field} onChange={(e) => setField(e.target.value)} className={input}><option value="" disabled>Choose a field</option>{Object.entries(fieldLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
              <span className="mt-1 block text-sm font-normal text-muted-foreground">We fill it in when you choose a role.</span>
            </label>
            <label>Job title on the offer<input id="title" name="title" required minLength={3} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} className={`${input} scroll-mt-10`} /></label>
            <div><label>Company<input id="company" name="companyName" list="known-companies" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={`${input} scroll-mt-10`} /></label>
              {close.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm" role="status">Do you mean {close.map((c) => <button key={c.id} type="button" className="min-h-11 underline" onClick={() => setName(c.name)}>{c.name}</button>)}</p>}</div>
          </div>
          {typed.length >= 2 && <Choice key={company?.id ?? typed} type="checkbox" name="confirmedCompany" value={company?.id ?? "new"} required title={company ? `Yes, the company is ${company.name}` : `${typed} is a new company, add it`} hint={company ? undefined : "Only you see it until a reviewer confirms the name."} />}

          <Choices id="where" legend="Where is the work?">
            <Choice name="place" value="morocco" icon={MapPin} title="In Morocco" hint="On site or hybrid" required checked={place === "morocco"} onChange={() => setPlace("morocco")} />
            <Choice name="place" value="remote" icon={House} title="Remote, from Morocco" checked={place === "remote"} onChange={() => setPlace("remote")} />
            <Choice name="place" value="abroad" icon={Plane} title="Only in another country" checked={place === "abroad"} onChange={() => setPlace("abroad")} />
          </Choices>
          {place === "abroad" ? <p role="status" className="note">GetHired lists work you can do from Morocco, so this offer can&apos;t be added. You can still <Link href={`/companies/new${typed ? `?name=${encodeURIComponent(typed)}` : ""}`} className="underline">add the company</Link> and say that it hires in other countries.</p>
            : <label>City {optional}<input name="city" list="known-cities" maxLength={80} value={city} onChange={(e) => { setCity(e.target.value); if (e.target.value && !place) setPlace("morocco"); }} autoComplete="off" className={`${input} max-w-md`} /></label>}

          <Choices id="how" legend="How do people apply?">
            <Choice name="way" value="web" icon={Globe} title="On a web page" hint="LinkedIn, Indeed, a careers site…" checked={way === "web"} onChange={() => setWay("web")} />
            <Choice name="way" value="email" icon={Mail} title="By email" hint="To a recruitment address" checked={way === "email"} onChange={() => setWay("email")} />
          </Choices>
          <input type="hidden" name="applyUrl" value={applyUrl} />
          {way === "web" ? <label>Link to the offer<input type="url" required maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={input} />
              {isShortLink(link.trim()) && <span role="status" className="mt-1 block text-sm">This is a short link. Open it, then paste the address of the page it leads to. Short links can&apos;t be shared.</span>}</label>
            : <div className="grid gap-5 sm:grid-cols-2">
              <label>Email address<input type="email" required maxLength={120} value={mail} onChange={(e) => setMail(e.target.value)} placeholder="recrutement@company.ma" className={input} />
                {isEmail(mail.trim()) && !isSharedMailbox(mail.trim()) && <span role="status" className="mt-1 block text-sm">This looks like one person&apos;s address. You can keep the offer for yourself, but we don&apos;t publish it.</span>}</label>
              <label>Subject they ask for {optional}<input maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={`Candidature : ${title || "job title"}`} className={input} /></label></div>}

          <Skills key={`must-${round}`} id="skills" name="requiredSkills" own="otherSkills" label="Skills it requires" hint="Add only what the offer names. Your fit score compares these with your profile." start={[...draft.requiredSkills, ...draft.otherSkills]} onChange={setSkills}
            ideas={[{ title: "Also named in the text you pasted:", skills: inText.filter((skill) => !draft.preferredSkills.includes(skill)) }, ...(role ? [{ title: `Often asked for ${role.title.toLowerCase()} roles. Tick one only if the offer says it:`, skills: role.coreSkills }] : [])]} />
          {type !== "internship" && <Choices legend="Experience it asks for" hint="A job that asks for more years than you have can't score high." small>{years.map(([value, label]) => <Choice key={value} name="minYears" value={value} title={label} defaultChecked={nearest(draft.minYears) === value} />)}</Choices>}

          <details className="rounded-lg border p-4" open={draft.preferredSkills.length > 0 || undefined}><summary className="cursor-pointer font-medium">More details {optional}</summary>
            <div className="mt-4 grid gap-5">
              <Skills key={`bonus-${round}`} name="preferredSkills" label="Nice to have" hint="Skills the offer calls a plus. They never lower your score." start={draft.preferredSkills} ideas={[]} />
              <Skills key={`tasks-${round}`} name="tasks" label="Work it describes" hint="What the person will do or use day to day." start={draft.tasks} ideas={role ? [{ title: "Usual work in this role:", skills: role.tasks }] : []} />
              <div className="grid gap-5 sm:grid-cols-3">
                <label>Monthly pay in dirhams<input name="monthlyMad" type="number" min={1} max={500000} defaultValue={draft.monthlyMad} className={input} /></label>
                <label>Starts<input name="startsOn" type="date" defaultValue={draft.startsOn} className={input} /></label>
                <label>Closes<input name="expiresOn" type="date" defaultValue={draft.expiresOn} className={input} /></label>
              </div>
              <label>Study level in the offer<textarea name="educationText" rows={2} maxLength={300} defaultValue={draft.educationText} placeholder="Copy the sentence, if there is one. It never changes a score." className={input} /></label>
            </div></details>

          <div className="grid gap-3 border-t pt-5">
            <h3 className="text-lg font-semibold">3. Save it for yourself, or share it</h3>
            {twins.length > 0 && <div className="note" role="status"><p className="font-semibold">We may already have this offer</p>
              <ul className="mt-1">{twins.map((o) => <li key={o.id}><Link href={`/opportunities/${encodeURIComponent(o.id)}`} target="_blank" className="inline-flex min-h-11 items-center underline">{o.title}{o.city ? `, ${o.city}` : ""}</Link></li>)}</ul>
              <Choice type="checkbox" name="different" value="on" required title="Mine is a different offer" /></div>}
            {!tech && <p className="note" role="status">This doesn&apos;t look like a tech offer. {notTech}</p>}
            <p className="text-muted-foreground">You can track it in both cases. Sharing sends it to a reviewer first, and nobody sees that it came from you.</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" name="intent" value="private" className="h-11 px-5" disabled={saving || place === "abroad"}>{saving ? "Saving…" : "Save for me only"}</Button>
              <Button type="submit" name="intent" value="share" variant="outline" className="h-11 px-5" disabled={saving || place === "abroad" || !tech}>Share with 1337 students</Button>
              {reviewer && <Button type="submit" name="intent" value="publish" variant="outline" className="h-11 px-5" disabled={saving || place === "abroad" || !tech}>Publish now (reviewer)</Button>}
            </div>
            {state && <p role="alert">{state.message}</p>}
          </div>
        </form>
      </section>}
    </div>
  );
}
