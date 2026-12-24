"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { type JobName, jobNameById, jobNames, learnFirst, namesFor } from "@/lib/job-names";
import { logoOf } from "@/lib/logos";
import { titleMeans } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import type { RoleStanding } from "@/services/roles";
import { RoleMap } from "./role-map";
import { rounded, RoleScore } from "./role-score";
import "./job-names.css";

/** A name seen in recent offers: how many, and the ones still open. */
export type SeenName = { id: string; offers: number; open: { id: string; title: string; company: string; companyId: string }[] };
const CHIPS = 8;
type Answer = { mix: string[]; name: JobName | null };

/** Turns the names companies invent into the simple roles of the map, and shows them there (UX-74). `intro` is the text above the map. */
export function CareerFinder({ roles, chosen, seen, first, intro }: { roles: RoleStanding[]; chosen: string | null; seen: SeenName[]; first?: string; intro: React.ReactNode }) {
  const start = jobNameById(first), [answer, setAnswer] = useState<Answer | null>(start ? { mix: [...start.mix], name: start } : null), [text, setText] = useState(start?.name ?? ""), [pair, setPair] = useState(["", ""]);
  const offers = new Map(seen.map((one) => [one.id, one])), asked = jobNames.filter((one) => offers.has(one.id)).sort((a, b) => offers.get(b.id)!.offers - offers.get(a.id)!.offers);
  // What offers say now, and the names students hear most (the first ones of the catalogue), even when no offer uses them today.
  const chips = [...new Set([...asked.slice(0, 3), ...jobNames.slice(0, 3), ...asked, ...jobNames])].slice(0, CHIPS);
  const show = (name: JobName) => { setText(name.name); setPair(["", ""]); setAnswer({ mix: [...name.mix], name }); };
  const type = (value: string) => { setText(value); setPair(["", ""]); const { name, roles: found } = titleMeans(value); setAnswer(found.length ? { mix: found.map((role) => role.id), name } : null); };
  const combine = (at: 0 | 1, id: string) => { const next = at ? [pair[0], id] : [id, pair[1]]; setPair(next); setText(""); const mix = [...new Set(next.filter(Boolean))]; setAnswer(mix.length ? { mix, name: null } : null); };
  const mix = (answer?.mix ?? []).flatMap((id) => roles.find((role) => role.id === id) ?? []), name = answer?.name ?? null, others = mix.length ? namesFor(mix.map((role) => role.id)).filter((one) => one.id !== name?.id) : [];
  const closest = mix.length > 1 && rounded(mix[0].score) !== rounded(mix[1].score) ? mix.toSorted((a, b) => b.score - a.score)[0] : null, open = name ? offers.get(name.id)?.open ?? [] : [], learn = learnFirst(mix);
  return <>
    <section id="names" className="job-names scroll-mt-5" aria-labelledby="names-title">
      <h2 id="names-title">What does this job title mean?</h2>
      <p>Companies invent new names for work you may already know. Write one to see the simple roles behind it.</p>
      <label className="names-search"><span className="sr-only">A job title</span><Search size={19} aria-hidden="true" /><input value={text} maxLength={120} list="job-names" placeholder="Forward deployed engineer, MLOps, AIOps…" onChange={(e) => type(e.target.value)} /></label>
      <datalist id="job-names">{jobNames.flatMap((one) => [one.name, ...one.aka]).map((one) => <option key={one} value={one} />)}</datalist>
      <ul className="names-chips" aria-label="Names to try">{chips.map((one) => <li key={one.id}><button type="button" aria-pressed={one.id === name?.id} onClick={() => show(one)}>{one.name}{offers.has(one.id) && <small>{offers.get(one.id)!.offers} {offers.get(one.id)!.offers === 1 ? "offer" : "offers"}</small>}</button></li>)}</ul>
      <div aria-live="polite">{mix.length > 0 ? <div className="names-card">
        <div><h3>{name?.name ?? mix.map((role) => role.title).join(" + ")}</h3>{name && <p className="names-aka">Also written {name.aka.join(", ")}</p>}</div>
        {name && <p className="names-says">{name.says}</p>}
        <ul className="names-mix">{mix.map((role, i) => <li key={role.id}>{i > 0 && <Plus size={20} aria-label="and" />}<Link href={`/roadmap/${role.id}`}><RoleScore score={role.score} size="sm" /><span><b>{role.title}</b><small>{role.about}</small></span></Link></li>)}</ul>
        {closest && <p><b>Start with {closest.title}.</b> You are closer to it, and the other half comes after.</p>}
        {learn.length > 0 && <div><h4>Learn these first</h4><ul className="names-learn">{learn.map(({ skill, both }) => <li key={skill}>{skillLabel(skill)}{both && <small>counts for both</small>}</li>)}</ul></div>}
        {others.length > 0 && <div><h4>{name ? "The same mix is also called" : "Companies call this"}</h4><ul className="names-chips">{others.map((one) => <li key={one.id}><button type="button" onClick={() => show(one)}>{one.name}</button></li>)}</ul></div>}
        {!name && mix.length > 1 && !others.length && <p>We know no common name for this mix. Look for both titles in the offers.</p>}
        {open.length > 0 && <div><h4>Open now</h4><ul className="names-open">{open.map((job) => <li key={job.id}><Link href={`/opportunities/${encodeURIComponent(job.id)}`}><CompanyLogo name={job.company} logo={logoOf(job.companyId)} size="sm" /><span><b>{job.title}</b><small>{job.company}</small></span><ArrowRight size={17} aria-hidden="true" /></Link></li>)}</ul></div>}
      </div> : text.trim().length > 2 && <p className="names-none">We don&apos;t know this name yet. <Link href="/opportunities/new" className="underline underline-offset-4">Add the offer</Link>, and we read what it really asks for.</p>}</div>
      <details><summary>Combine two roles yourself</summary><div className="names-pair">{([0, 1] as const).map((at) => <label key={at}>{at ? "And" : "I like"}<select value={pair[at]} onChange={(e) => combine(at, e.target.value)}><option value="">Choose a role</option>{roles.toSorted((a, b) => a.title.localeCompare(b.title)).map((role) => <option key={role.id} value={role.id} disabled={role.id === pair[1 - at]}>{role.title}</option>)}</select></label>)}</div></details>
    </section>
    <section id="map" aria-labelledby="map-title" className="map-section scroll-mt-5">{intro}<RoleMap roles={roles} chosen={chosen} mix={mix.map((role) => role.id)} /></section>
  </>;
}
