import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";

/** What the CV is made for: a live offer, a company with or without one, or a kind of work. */
export type CvTarget = { id: string; group: "offer" | "company" | "role"; label: string; role: string | null; skills: string[]; tracked?: boolean; company: { id: string; name: string } | null; offer: { title: string; to: string } | null };
export const targetName = (one: CvTarget) => one.offer ? `${one.label}, ${one.company!.name}` : one.label;
const groups = [["offer", "Live offers"], ["company", "Companies, even with no open offer"], ["role", "A kind of work"]] as const;

/** One tap for the likely ones, a list for all the others. */
export function TargetPicker({ targets, target, pick }: { targets: CvTarget[]; target: CvTarget; pick: (id: string) => void }) {
  const offers = targets.filter((one) => one.offer).slice(0, 3), quick = target.company && !offers.includes(target) ? [target, ...offers.slice(0, 2)] : offers;
  return <section className="cv-card" aria-labelledby="cv-for">
    <h2 id="cv-for">Where are you applying?</h2>
    {quick.length > 0 && <ul className="cv-picks">{quick.map((one) => <li key={one.id}><button type="button" aria-pressed={one.id === target.id} onClick={() => pick(one.id)}>
      <CompanyLogo name={one.company!.name} logo={logoOf(one.company!.id)} size="sm" /><span><b>{one.label}</b><small>{one.offer ? one.company!.name : "Any role there"}{one.tracked && ", you track it"}</small></span></button></li>)}</ul>}
    <label>{quick.length ? "Or choose another offer, a company or a role" : "Choose a company or a role"}<select value={target.id} onChange={(e) => pick(e.target.value)}>
      {groups.map(([id, name]) => { const all = targets.filter((one) => one.group === id); return all.length > 0 && <optgroup key={id} label={name}>{all.map((one) => <option key={one.id} value={one.id}>{targetName(one)}</option>)}</optgroup>; })}</select></label>
  </section>;
}
