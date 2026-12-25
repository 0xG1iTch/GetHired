"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { Evidence, Project } from "@/lib/contracts";
import type { PathPreferences } from "@/services/preferences";
import type { Mission } from "@/lib/mission";
import { RoleMap } from "@/components/paths/role-map";
import { RoleScore, shownText } from "@/components/paths/role-score";
import { CityPicker } from "@/components/profile/city-picker";
import { ByHand, SkillCard } from "@/components/profile/skill-cards";
import { placesText } from "@/lib/cities";
import { aRole, roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import type { ProjectCard } from "@/services/project-skills";
import type { RoleStanding } from "@/services/roles";
import { missionAction } from "./actions";

const SHOWN = 3;
export type GuideProps = { proposal?: Partial<Mission>; onClose?: () => void; choice: PathPreferences; rows: Evidence[]; projects: Project[]; cards: ProjectCard[]; standings: RoleStanding[] };

/** The same cards as Projects & skills, so a skill is confirmed in one way only. */
export function Contributions({ rows, cards }: Pick<GuideProps, "rows"|"cards">) {
  const confirmed = [...new Set(rows.filter(r => r.status === "confirmed").map(r => skillLabel(r.skill)))];
  const waiting = cards.filter(card => card.waiting > 0);
  return <div className="contributions grid gap-4">
    {confirmed.length > 0 && <p>Confirmed · {confirmed.join(" / ")}</p>}
    {waiting.length > 0 && <ul className="grid gap-4">{waiting.slice(0, 2).map(card =>
      <SkillCard key={card.id + card.chips.map(chip => chip.skill + chip.state).join()} card={card}/>)}</ul>}
    {!waiting.length && !confirmed.length && <p>Bring in your work and we suggest its skills. Only the ones you confirm count.</p>}
    <Link className={cards.length ? undefined : "solid"} href={cards.length ? "/settings/projects" : "/settings/projects/import"}>{cards.length ? "Review all projects" : "Add GitHub projects"}</Link>
    {!waiting.length && !confirmed.length && <details><summary>Or add one skill by hand</summary><ByHand/></details>}
  </div>;
}

export function MissionGuide({ choice, rows, cards, standings, onClose, proposal }: GuideProps) {
  const [step, setStep] = useState<"evidence"|"direction"|"preferences"|"review">(
    proposal ? "review" : choice.draft?.step ?? (choice.approved || (rows.some(r => r.status === "confirmed") && !rows.some(r => r.status === "proposed")) ? "direction" : "evidence"));
  const [mission, set] = useState<Mission>({
    ...choice.preferences, pathId: choice.pathId ?? standings[0].id, qualification: choice.qualification ?? "unknown", ...choice.draft?.mission, ...proposal,
  });
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  const [closed, close] = useState(false);
  const title = (id: string) => roleById(id)?.title;
  const chosen = standings.find(role => role.id === mission.pathId);
  function save(next: "preferences"|"review"|"approve"|"cancel", value = mission) {
    start(async () => {
      const ok = await missionAction(next === "approve" ? { action: next, mission: value } :
        next === "cancel" ? { action: next } : { action:"draft", draft:{step: next,mission:value} }).catch(() => false);
      setError(!ok);
      if (ok) {
        set(value);
        if (next === "cancel" && !choice.approved) {
          set({ ...choice.preferences, pathId: choice.pathId ?? standings[0].id, qualification: choice.qualification ?? "unknown" });
          setStep("direction");
        } else if (next === "approve" || next === "cancel") { close(true); onClose?.(); }
        else setStep(next);
      }
    });
  }
  const alternatives = standings.filter(role => role.id !== mission.pathId);
  function selectRole(pathId: string) {
    set({...mission, pathId});
    requestAnimationFrame(() => {
      const selected = document.querySelector<HTMLButtonElement>("#mission-setup .direction[aria-pressed=true]");
      selected?.focus({preventScroll:true});
      selected?.scrollIntoView({block:"nearest"});
    });
  }
  const quickStart = !choice.approved && !choice.draft && !proposal && !mission.startFrom && !mission.minMonthlyMad;
  const pickDirection = () => {
    // Evidence confirmed on this step can change the leader after the guide mounted.
    if (!choice.pathId && !choice.draft) set({...mission, pathId:standings[0].id});
    setStep("direction");
  };
  const direction = (role: RoleStanding) => <button key={role.id} type="button" className="direction" aria-pressed={mission.pathId === role.id} disabled={busy} onClick={() => selectRole(role.id)}>
    <span className="direction-mark">{mission.pathId === role.id && <Check size={15}/>}</span>
    <span className="direction-text"><strong>{role.title}</strong><span>{role.about}</span>
      <small>{role.shown.length ? <>You show <b>{shownText(role.shown,2)}</b>.</> : "No confirmed evidence for this role yet."}</small>
      {role.next[0] && <small>Next, show {skillLabel(role.next[0].skill)}{role.next[0].again ? " in a second project" : " in a project"}.</small>}
      {mission.pathId === role.id && <small className="mt-1"><b>On the job</b> · {role.day}</small>}
    </span>
    <RoleScore score={role.score}/>
  </button>;
  if (closed) return <Link className="solid" href="/agent">Return to briefing</Link>;
  const labels = { evidence:"What did you build?", direction:"Where should we focus?", preferences:"What should I look for?", review:"Does this sound right?" };
  return <section className="guide" id="mission-setup" tabIndex={-1}>
    <div className="micro">Step {{evidence:"1 of 4 · Your projects",direction:"2 of 4 · Your direction",preferences:"3 of 4 · Your preferences",review:"4 of 4 · Check it"}[step]}</div>
    <h2 className="lead-title">{labels[step]}</h2>
    {step === "evidence" && <>
      {(cards.length > 0 || rows.length > 0) && <p>Start with one project. I’ll use only the work you confirm to suggest a direction.</p>}
      <Contributions {...{rows,cards}}/>
      <div className="controls"><button className={cards.length || rows.length ? "solid" : ""} onClick={pickDirection}>Explore directions <ArrowRight size={16}/></button>
      <Link href="/settings/connections">Connect accounts</Link></div>
    </>}
    {step === "direction" && <>
      <p>{standings[0].shown.length
        ? <>Your closest {standings[0].score === standings[1]?.score ? "matches include" : "match is"} <strong>{standings[0].title}</strong>. Compare alternatives below.</>
        : "These are examples to explore. Confirm a skill for a personal recommendation."}</p>
      {chosen && direction(chosen)}
      {quickStart && <div className="direction-start">
        <label>Find <select disabled={busy} value={mission.engagement} onChange={event => set({...mission, engagement:event.target.value as Mission["engagement"]})}>
          <option value="internship">Internships</option><option value="job">Jobs</option></select></label>
        <span>{chosen?.title} · {placesText(mission.cities)}{mission.remoteOk && " · Remote welcome"}</span>
      </div>}
      <div className="controls">
        {quickStart && <button className="solid" disabled={busy} onClick={() => save("approve")}>Start my search <ArrowRight size={16}/></button>}
        <button className={quickStart ? "" : "solid"} disabled={busy} onClick={() => save("preferences")}>{quickStart ? "Edit location, dates or pay" : "Set preferences"}</button>
        <button disabled={busy} onClick={() => setStep("evidence")}>Review contributions</button></div>
      <h2 className="mt-8 mb-3 text-lg">Other directions</h2>
      {alternatives.slice(0, SHOWN - 1).map(direction)}
      {alternatives.length >= SHOWN && <details><summary className="cursor-pointer py-3 underline">Show {alternatives.length - SHOWN + 1} more roles</summary>{alternatives.slice(SHOWN - 1).map(direction)}</details>}
      <details className="map-section direction-map"><summary>Explore related roles on the map</summary>
        <RoleMap key={mission.pathId} roles={standings} chosen={mission.pathId} choose={selectRole}/></details>
    </>}
    {step === "preferences" && <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      save("review",{...mission, engagement:data.get("engagement") as Mission["engagement"],
        cities:String(data.get("cities")).split(",").map(s => s.trim()).filter(Boolean),
        remoteOk:data.has("remote"), startFrom:String(data.get("start")) || null,
        minMonthlyMad:Number(data.get("pay")) || null});
    }}>
      <p>These only rank your offers. You can change them at any time, and nobody else sees them.</p>
      <div className="mission-fields">
        <label>Looking for<select name="engagement" defaultValue={mission.engagement}><option value="internship">Internship</option><option value="job">Job</option></select></label>
        <label>Start date<input type="date" name="start" defaultValue={mission.startFrom ?? ""}/></label>
        <label>Monthly pay preference (MAD)<input name="pay" type="number" min={1} defaultValue={mission.minMonthlyMad ?? ""}/></label>
        <div className="wide"><CityPicker initial={mission.cities}/></div>
        <label><input name="remote" type="checkbox" defaultChecked={mission.remoteOk}/> Open to remote work</label>
      </div>
      <div className="controls"><button className="solid" disabled={busy}>Preview mission <ArrowRight size={16}/></button>
        <button type="button" onClick={() => setStep("direction")}>Change direction</button></div>
    </form>}
    {step === "review" && <>
      {choice.approved && <p>Current search · {title(choice.pathId ?? "")} · {choice.preferences.engagement} · {placesText(choice.preferences.cities)}</p>}
      <p>I’ll look for {mission.engagement === "internship" ? "an internship" : "a job"} as {aRole(title(mission.pathId) ?? "")}. Place: {placesText(mission.cities)}{mission.remoteOk && ", or remote"}.</p>
      <dl>{[
        ["Direction",title(mission.pathId)],["Evidence",chosen?.shown.length ? shownText(chosen.shown,6) : "No confirmed skill for it yet"],
        ["Available",mission.startFrom ?? "Flexible"],["Pay",mission.minMonthlyMad ? mission.minMonthlyMad+" MAD/month" : "Flexible"],
        ["Search", "Morocco · browse 42 Intra separately"],
      ].map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      <p>A degree in a listing never hides a role from you or lowers its score. The offer’s page quotes it, so you can ask the employer.</p>
      <div className="controls"><button className="solid" disabled={busy} onClick={() => save("approve")}>{choice.approved ? "Confirm changes" : "Start my search"} <ArrowRight size={16}/></button>
        <button disabled={busy} onClick={() => save("preferences")}>Edit answers</button></div>
    </>}
    {error && <p role="alert">Couldn’t save. Check your answers and try again.</p>}
    {(choice.approved || choice.draft) && <button className="mt-6 text-sm underline" disabled={busy} onClick={() => save("cancel")}>Discard changes</button>}
  </section>;
}
