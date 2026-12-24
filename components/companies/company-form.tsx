"use client";
import Link from "next/link";
import { startTransition, useActionState, useId, useState } from "react";
import { House, MapPin, Plane } from "lucide-react";
import { addCompanyAction } from "@/app/(app)/companies/actions";
import { CityPicker } from "@/components/profile/city-picker";
import { Button } from "@/components/ui/button";
import { Choice, Choices } from "@/components/ui/choice";
import { LogoPicker } from "@/components/ui/logo-picker";
import { isEmail, isSharedMailbox } from "@/lib/apply";
import type { Company } from "@/lib/contracts";
import { findCompany, similarCompanies } from "@/lib/experience";
import { sectors } from "@/lib/offers";
import { CompanyLogo } from "./logo";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
const optional = <span className="font-normal text-muted-foreground">(optional)</span>;
const usual = 8;
const countries = ["France", "Spain", "Belgium", "Germany", "Netherlands", "Switzerland", "Italy", "Portugal", "United Kingdom", "Ireland", "Canada", "United States", "United Arab Emirates", "Saudi Arabia", "Qatar", "Tunisia", "Algeria", "Egypt", "Senegal", "Côte d'Ivoire"];
type Hires = "morocco" | "remote" | "abroad";
type Facts = { website?: string | null; careers_url?: string | null; sector?: string | null; about?: string | null; cities?: string[]; logo?: string | null; hires?: Hires[]; country?: string | null; apply_email?: string | null; linkedin?: string | null };

/** Everything but the name. Also used on the Review page, so a reviewer edits exactly what goes public. */
export function CompanyFacts({ name, facts = {} }: { name: string; facts?: Facts }) {
  const id = useId(); // several of these forms can be on the Review page
  const [logo, setLogo] = useState(facts.logo ?? ""), [about, setAbout] = useState(facts.about ?? ""), [mail, setMail] = useState(facts.apply_email ?? "");
  const [sector, setSector] = useState(facts.sector ?? ""), [all, setAll] = useState(sectors.indexOf((facts.sector ?? "") as never) >= usual), [own, setOwn] = useState(!!facts.sector && !sectors.includes(facts.sector as never));
  const [hires, setHires] = useState<Hires[]>(facts.hires ?? []);
  const toggle = (where: Hires, on: boolean) => setHires((now) => on ? [...now.filter((h) => !(where === "abroad" && h === "morocco") && !(where === "morocco" && h === "abroad")), where] : now.filter((h) => h !== where));
  const where = [hires.includes("morocco") && "Morocco", hires.includes("abroad") && "Other countries", hires.includes("remote") && "Remote"].filter(Boolean).join(" · ");
  return <>
    <div className="preview" aria-label="Preview"><CompanyLogo name={name.trim() || "?"} logo={logo} /><div className="min-w-0"><strong>{name.trim() || "Company name"}</strong><p>{[sector || "Sector", where || "Where it hires"].join(" · ")}</p>{about.trim() && <p>{about}</p>}</div></div>
    <LogoPicker of={name} initial={facts.logo ?? ""} onChange={setLogo} />
    <Choices legend="Where does it hire?" hint="Choose all that are true.">
      <Choice type="checkbox" name="hires" value="morocco" icon={MapPin} title="In Morocco" checked={hires.includes("morocco")} onChange={(e) => toggle("morocco", e.target.checked)} />
      <Choice type="checkbox" name="hires" value="remote" icon={House} title="Remotely" hint="People work from home" checked={hires.includes("remote")} onChange={(e) => toggle("remote", e.target.checked)} />
      <Choice type="checkbox" name="hires" value="abroad" icon={Plane} title="Only in other countries" hint="It has no office here" checked={hires.includes("abroad")} onChange={(e) => toggle("abroad", e.target.checked)} />
    </Choices>
    {hires.includes("abroad") ? <label>Which country? {optional}<input name="country" list={`${id}-countries`} maxLength={40} defaultValue={facts.country ?? ""} autoComplete="off" className={`${input} max-w-md`} /></label>
      : hires.includes("morocco") && <CityPicker initial={facts.cities ?? []} label="In which cities?" empty="No city chosen yet. Leave it empty if you don't know." />}
    <datalist id={`${id}-countries`}>{countries.map((c) => <option key={c} value={c} />)}</datalist>
    <input type="hidden" name="sector" value={sector} />
    <Choices legend={<>What kind of company is it? {optional}</>} small>
      {(all ? sectors : sectors.slice(0, usual)).map((s) => <Choice key={s} name={`${id}-sector`} value={s} title={s} checked={!own && sector === s} onChange={() => { setOwn(false); setSector(s); }} />)}
      <Choice name={`${id}-sector`} value="other" title="Another one" checked={own} onChange={() => { setOwn(true); setSector(""); }} />
    </Choices>
    {!all && <button type="button" className="min-h-11 w-fit text-sm underline" onClick={() => setAll(true)}>Show all {sectors.length} kinds</button>}
    {own && <label>Write its sector<input maxLength={40} value={sector} onChange={(e) => setSector(e.target.value)} className={`${input} max-w-md`} /></label>}
    <label>What it does, in one sentence {optional}<input name="about" minLength={5} maxLength={160} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Builds payment software for banks." className={input} /></label>
    <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2"><legend className="mb-3 font-medium">How do people reach it? {optional}</legend>
      <label>Website<input name="website" type="url" maxLength={300} defaultValue={facts.website ?? ""} placeholder="https://" className={input} /></label>
      <label>Careers page<input name="careersUrl" type="url" maxLength={300} defaultValue={facts.careers_url ?? ""} placeholder="https://" className={input} /></label>
      <label>LinkedIn page<input name="linkedin" inputMode="url" maxLength={300} defaultValue={facts.linkedin ?? ""} placeholder="linkedin.com/company/name" className={input} /></label>
      <label>Recruitment email<input name="applyEmail" type="email" maxLength={120} value={mail} onChange={(e) => setMail(e.target.value)} placeholder="recrutement@company.ma" className={input} />
        {isEmail(mail.trim()) && !isSharedMailbox(mail.trim()) && <span role="status" className="mt-1 block text-sm">Give a mailbox a team shares, such as careers@ or recrutement@, never one person&apos;s address.</span>}</label>
    </fieldset>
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
    <form className="grid gap-6 rounded-lg border p-5" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => save(data));
    }}>
      <div>
        <label>Company name<input name="name" required minLength={2} maxLength={100} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
        <div role="status" className="mt-2 text-sm empty:hidden">
          {full && <p>We already have {known.name}. <Link href={page(known.id)} className="text-primary underline">Open its page</Link></p>}
          {known && !full && <p>We only know the name of {known.name}. Tell us more and everyone can use it.</p>}
          {close.length > 0 && <p>Is it one of these? {close.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link href={page(c.id)} className="text-primary underline">{c.name}</Link></span>)}</p>}
        </div>
      </div>
      <CompanyFacts name={name} />
      <div className="grid gap-3 border-t pt-5">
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
