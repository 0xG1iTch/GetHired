"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import type { Written } from "@/lib/language";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import { hasWords } from "@/lib/search";

/** What the CV is made for: a live offer, a company with or without one, or a kind of work. `mine` is the career path the student chose. */
export type CvTarget = { id: string; group: "offer" | "company" | "role"; label: string; role: string | null; skills: string[]; tracked?: boolean; mine?: boolean; company: { id: string; name: string } | null; offer: { title: string; to: string } | null; written?: Written[] };
export const targetName = (one: CvTarget) => one.offer ? `${one.label}, ${one.company!.name}` : one.label;
const groups = [["offer", "An offer"], ["company", "A company, even with no open offer"], ["role", "A kind of work"]] as const;
const FIRST = 4;

/** Everything a CV can be made for, in one place (UX-107). `shown` is the skills the CV already says, or null without a CV. */
export function TargetPicker({ targets, target, pick, shown }: { targets: CvTarget[]; target: CvTarget | null; pick: (id: string) => void; shown: ReadonlySet<string> | null }) {
  const [typed, setTyped] = useState(""), found = targets.filter((one) => hasWords(`${one.label} ${one.company?.name ?? ""} ${one.role ?? ""}`, typed));
  const hint = (one: CvTarget) => [one.offer && one.company!.name, one.group === "company" && "Any role there", one.tracked && "you track it", one.mine && "your career path",
    one.group === "role" && shown && `your CV shows ${one.skills.filter((skill) => shown.has(skill)).length} of its ${one.skills.length} main skills`].filter(Boolean).join(", ");
  const row = (one: CvTarget) => <li key={one.id}><button type="button" aria-pressed={one.id === target?.id} onClick={() => pick(one.id)}>
    {one.company && <CompanyLogo name={one.company.name} logo={logoOf(one.company.id)} size="sm" />}<span><b>{one.label}</b>{hint(one) && <small>{hint(one)}</small>}</span></button></li>;
  return <div className="cv-targets">
    <label className="offer-query"><span className="sr-only">Search an offer, a company or a role</span><Search size={17} aria-hidden="true" /><input type="search" value={typed} maxLength={60} autoComplete="off" placeholder="Search an offer, a company or a role" onChange={(e) => setTyped(e.target.value)} /></label>
    {groups.map(([id, name]) => { const all = found.filter((one) => one.group === id); return all.length > 0 && <section key={id} aria-label={name}><h3>{name}</h3>
      <ul className="cv-picks">{all.slice(0, FIRST).map(row)}</ul>
      {all.length > FIRST && <details><summary>Show {all.length - FIRST} more</summary><ul className="cv-picks">{all.slice(FIRST).map(row)}</ul></details>}</section>; })}
    {!found.length && <p role="status">Nothing matches “{typed}”. Try a company name or a kind of work.</p>}
  </div>;
}
