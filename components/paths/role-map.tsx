"use client";
import Link from "next/link";
import { useState } from "react";
import { askAbout, roleLinks } from "@/lib/roles";
import type { RoleStanding } from "@/services/roles";
import { AskAgent } from "./ask-agent";
import { linkText, rounded, RoleScore, shownText, stepText } from "./role-score";

/** Column and row of each role. Close roles sit next to each other, and no line crosses a third role. */
export const places: Record<string, readonly [number, number]> = {
  embedded: [1, 1], sysadmin: [2, 1], cloud: [3, 1], qa: [4, 1], frontend: [5, 1],
  systems: [1, 2], security: [2, 2], devops: [3, 2], fullstack: [4, 2], mobile: [5, 2],
  game: [1, 3], "data-engineer": [2, 3], backend: [3, 3], "business-apps": [4, 3],
  "data-analyst": [1, 4], "ml-engineer": [2, 4], "ai-engineer": [3, 4],
};
const at = (id: string) => { const [column, row] = places[id]; return { x: column * 20 - 10, y: row * 20 - 10 }; };
const short = (title: string) => title === "Data engineer" ? title : title.replace(/ (developer|engineer|programmer|administrator|consultant)$/, "");

export function RoleMap({ roles, chosen }: { roles: RoleStanding[]; chosen: string | null }) {
  const [selected, select] = useState(chosen ?? roles[0].id);
  const role = roles.find((r) => r.id === selected) ?? roles[0];
  const near = new Set(role.links.map((link) => link.id));
  return <div className="role-map">
    <div className="map-board">
      <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">{roleLinks.map(([a, b]) => {
        const from = at(a), to = at(b);
        return <line key={a + b} x1={from.x} y1={from.y} x2={to.x} y2={to.y} data-on={a === role.id || b === role.id || undefined} />;
      })}</svg>
      <ul>{roles.map((r) => <li key={r.id} style={{ left: `${at(r.id).x}%`, top: `${at(r.id).y / 0.8}%` }}>
        <button type="button" aria-pressed={r.id === role.id} data-near={near.has(r.id) || undefined} aria-label={`${r.title}, ${rounded(r.score)} out of 100${r.id === chosen ? ", your path" : ""}`} onClick={() => select(r.id)}>
          <span>{short(r.title)}</span><b>{rounded(r.score)}</b></button></li>)}</ul>
      <p className="map-key">A line means the two roles share skills.</p>
    </div>
    <section className="map-panel" aria-live="polite" aria-label="Selected role">
      <div className="map-head"><div><h3>{role.title}</h3><p>{role.about}</p></div><RoleScore score={role.score} /></div>
      <dl>
        <div><dt>You show</dt><dd>{role.shown.length ? shownText(role.shown) : "None of its skills is confirmed yet."}</dd></div>
        <div><dt>Add next</dt><dd>{role.next.slice(0, 2).map(stepText).join(", ") || "Everything we can check is there. The rest comes from the job."}</dd></div>
        {role.links.map((link) => <div key={link.id}><dt><button type="button" onClick={() => select(link.id)}>{link.title}</button></dt><dd>{linkText(link)}</dd></div>)}
      </dl>
      <div className="controls"><Link className="solid" href={`/paths/${role.id}`}>Open this role</Link><AskAgent question={askAbout(role.title)}>Ask the agent about it</AskAgent></div>
    </section>
  </div>;
}
