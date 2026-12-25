"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { askAbout, roleLinks } from "@/lib/roles";
import type { RoleStanding } from "@/services/roles";
import { AskAgent } from "./ask-agent";
import { skillLabel } from "@/lib/skills";
import { rounded, RoleScore } from "./role-score";

/** Column and row of each role. Close roles sit next to each other, and no line crosses a third role. */
export const places: Record<string, readonly [number, number]> = {
  "it-support": [1, 1], "soc-analyst": [2, 1], game: [3, 1], systems: [4, 1], embedded: [5, 1],
  network: [1, 2], sysadmin: [2, 2], security: [3, 2], validation: [4, 2],
  "ai-engineer": [1, 3], cloud: [2, 3], devops: [3, 3], qa: [4, 3],
  "ml-engineer": [1, 4], "data-engineer": [2, 4], backend: [3, 4], fullstack: [4, 4], frontend: [5, 4],
  "data-scientist": [1, 5], "data-analyst": [2, 5], "business-apps": [3, 5], "low-code": [4, 5], mobile: [5, 5],
};
const at = (id: string) => { const [column, row] = places[id]; return { x: column * 20 - 10, y: row * 20 - 10 }; };
const short = (title: string) => title === "Data engineer" ? title : title.replace(/ (developer|engineer|programmer|administrator|consultant)$/, "");

export function MapBoard({ roles, chosen, selected, select, mix = [] }: {
  roles: Pick<RoleStanding, "id" | "title" | "score">[];
  chosen: string | null;
  selected: string;
  select: (id: string) => void;
  /** The roles behind the job title they looked up. */
  mix?: readonly string[];
}) {
  const [over, setOver] = useState<string | null>(null), active = over ?? selected; // pointing at a role previews its lines, a click keeps them
  const near = new Set(roleLinks.flatMap(([a, b]) => a === active ? [b] : b === active ? [a] : []));
  const shown = roles.find((r) => r.id === active)!, from = at(active), names = roles.filter((r) => near.has(r.id)).map((r) => short(r.title));
  // On a phone the map is wider than the screen: the selected role comes to the middle (UX-110).
  const frame = useRef<HTMLDivElement>(null), { x } = at(selected);
  useEffect(() => {
    const box = frame.current!, seen = new ResizeObserver(() => box.scrollTo({ left: x / 100 * box.scrollWidth - box.clientWidth / 2 }));
    seen.observe(box);
    return () => seen.disconnect();
  }, [x]);
  return <>
    <p className="map-read"><b>{shown.title}, {rounded(shown.score)}%</b> One step from {names.join(", ").replace(/, ([^,]+)$/, " and $1")}.</p>
    <div className="map-scroll" ref={frame}><div className="map-board" data-over={over && over !== selected ? "" : undefined} onPointerLeave={() => setOver(null)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {roleLinks.map(([a, b]) => <line key={a + b} x1={at(a).x} y1={at(a).y} x2={at(b).x} y2={at(b).y} />)}
        <g key={active} style={{ transformOrigin: `${from.x}px ${from.y}px` }}>{[...near].map((id) => { const line = { x1: from.x, y1: from.y, x2: at(id).x, y2: at(id).y }; return <Fragment key={id}><line {...line} data-on="" /><line {...line} data-run="" /></Fragment>; })}</g>
      </svg>
      <ul>{roles.map((r) => <li key={r.id} style={{ left: `${at(r.id).x}%`, top: `${at(r.id).y}%` }}>
        <button type="button" aria-pressed={r.id === selected} data-near={near.has(r.id) || undefined} data-active={r.id === active || undefined} data-mix={mix.includes(r.id) || undefined} aria-label={`${r.title}, ${rounded(r.score)}%${r.id === chosen ? ", your path" : ""}${mix.includes(r.id) ? ", part of the title you looked up" : ""}`}
          onClick={() => select(r.id)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(r.id); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOver(r.id); }} onBlur={() => setOver(null)}>
          <span>{short(r.title)}</span><b>{rounded(r.score)}%</b><i aria-hidden="true" style={{ width: `${rounded(r.score)}%`, animationDelay: `${places[r.id][1] * 70}ms` }} /></button></li>)}</ul>
    </div></div>
    <p className="map-key"><span className="map-swipe">Swipe the map sideways to see every role. </span>Choose a role to see where it leads. The bar in each box is how close you are.{mix.length > 0 && " A blue box is part of the title you looked up."}</p>
  </>;
}

/** With `choose`, the map is a way to pick a direction. Without it, a way to explore. */
export function RoleMap({ roles, chosen, choose, mix }: { roles: RoleStanding[]; chosen: string | null; choose?: (id: string) => void; mix?: readonly string[] }) {
  const [selected, select] = useState(chosen ?? roles[0].id);
  const role = roles.find((r) => r.id === selected) ?? roles[0];
  const fresh = role.next.filter((step) => !step.again).slice(0, 3);
  return <div className="role-map">
    <MapBoard roles={roles} chosen={chosen} selected={role.id} select={select} mix={mix} />
    <section className="map-panel" aria-live="polite" aria-label="Selected role">
      <div className="map-head"><div><h3>{role.title}</h3><p>{role.about}</p></div><RoleScore score={role.score} /></div>
      <div className="map-skills"><h4>{role.shown.length ? `You show ${role.shown.length} of its skills` : "None of its skills is confirmed yet"}</h4>{role.shown.slice(0, 6).map(({ skill }) => <span key={skill} data-on="">{skillLabel(skill)}</span>)}{role.shown.length > 6 && <small>and {role.shown.length - 6} more</small>}</div>
      <div className="map-skills"><h4>{fresh.length ? "Add next, and the points each one brings" : "Everything we can check is there. The rest comes from the job."}</h4>{fresh.map((step) => <span key={step.skill}>{skillLabel(step.skill)} +{Math.max(1, rounded(step.score) - rounded(role.score))}</span>)}</div>
      <h4 className="mt-5 text-sm font-semibold">One step away</h4>
      <div className="map-near">{role.links.map((link) => <button key={link.id} type="button" onClick={() => select(link.id)}><strong>{link.title}</strong><b>{rounded(link.score)}%</b><small>{link.add.length ? `${link.add.length} new ${link.add.length === 1 ? "skill" : "skills"}` : link.have.length ? "You show its main skills" : "Same main skills"}</small></button>)}</div>
      <div className="controls">{choose ? <button type="button" className="solid" disabled={role.id === chosen} onClick={() => choose(role.id)}>{role.id === chosen ? "Your direction" : "Choose this direction"}</button> : <><Link className="solid" href={`/roadmap/${role.id}`}>Open this role</Link><AskAgent question={askAbout(role.title)}>Ask the agent about it</AskAgent></>}</div>
    </section>
  </div>;
}
