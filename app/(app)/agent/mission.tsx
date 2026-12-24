"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { Evidence, Project } from "@/lib/contracts";
import type { PathPreferences } from "@/services/preferences";
import { studyLabels, degreeLabels, type Mission } from "@/lib/mission";
import { rounded, shownText, stepText } from "@/components/paths/role-score";
import { CityPicker } from "@/components/profile/city-picker";
import { ByHand, SkillCard } from "@/components/profile/skill-cards";
import { placesText } from "@/lib/cities";
import { aRole, roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import type { ProjectCard } from "@/services/project-skills";
import type { RoleStanding } from "@/services/roles";
import { missionAction } from "./actions";

const SHOWN = 6;
export type GuideProps = { proposal?: Partial<Mission>; onClose?: () => void; choice: PathPreferences; rows: Evidence[]; projects: Project[]; cards: ProjectCard[]; standings: RoleStanding[] };

/** The same cards as Projects & skills, so a skill is confirmed in one way only. */
export function Contributions({ rows, cards }: Pick<GuideProps, "rows"|"cards">) {
  const confirmed = [...new Set(rows.filter(r => r.status === "confirmed").map(r => skillLabel(r.skill)))];
  const waiting = cards.filter(card => card.waiting > 0);
  return <div className="contributions grid gap-4">
    {confirmed.length > 0 && <p>Confirmed · {confirmed.join(" / ")}</p>}
    {waiting.length > 0 && <ul className="grid gap-4">{waiting.slice(0, 2).map(card =>
      <SkillCard key={card.id + card.chips.map(chip => chip.skill + chip.state).join()} card={card}/>)}</ul>}
    {!waiting.length && !confirmed.length && <><p>Bring in your work and we suggest its skills, or add one by hand.</p><ByHand/></>}
    <Link href={cards.length ? "/profile" : "/profile/import"}>{cards.length ? "Review all projects" : "Add GitHub projects"} ↗</Link>
  </div>;
}

export function MissionGuide({ choice, rows, cards, standings, onClose, proposal }: GuideProps) {
  const [step, setStep] = useState<"evidence"|"direction"|"preferences"|"review">(
    proposal ? "review" : choice.draft?.step ?? (choice.approved || (rows.some(r => r.status === "confirmed") && !rows.some(r => r.status === "proposed")) ? "direction" : "evidence"));
  const [mission, set] = useState<Mission>(choice.draft?.mission ?? {
    ...choice.preferences, pathId: choice.pathId ?? standings[0].id, enrollment: choice.enrollment, qualification: choice.qualification ?? "unknown", ...proposal,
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
          set({ ...choice.preferences, pathId: choice.pathId ?? standings[0].id, enrollment: choice.enrollment, qualification: choice.qualification ?? "unknown" });
          setStep("direction");
        } else if (next === "approve" || next === "cancel") { close(true); onClose?.(); }
        else setStep(next);
      }
    });
  }
  const direction = (role: RoleStanding) => <button key={role.id} type="button" className="direction" aria-pressed={mission.pathId === role.id} onClick={() => set({...mission,pathId:role.id})}>
    <span className="micro">{rounded(role.score)} / 100</span><strong>{role.title}</strong><span>{role.about}</span>
    <small>{role.shown.length ? `You show ${shownText(role.shown,3)}.` : "Nothing confirmed for it yet."}{role.next[0] && ` Next, ${stepText(role.next[0])}.`}</small>{mission.pathId === role.id && <Check size={20}/>}
  </button>;
  if (closed) return <Link className="solid" href="/agent">Return to briefing</Link>;
  const labels = { evidence:"What did you build?", direction:"Where should we focus?", preferences:"What should I look for?", review:"Does this sound right?" };
  return <section className="guide" id="mission-setup" tabIndex={-1}>
    <div className="micro">Your mission / 0{Object.keys(labels).indexOf(step)+1} of 04</div>
    <h1>{labels[step]}</h1>
    {step === "evidence" && <>
      <p>Start with one project. I’ll use only the work you confirm to suggest a direction.</p>
      <Contributions {...{rows,cards}}/>
      <div className="controls"><button className="solid" onClick={() => setStep("direction")}>Explore directions <ArrowRight size={16}/></button>
      <Link href="/settings#connections">Connect accounts</Link></div>
    </>}
    {step === "direction" && <>
      <p>{standings[0].shown.length ? "Every role, closest to your confirmed work first. Choose the one you want me to prioritize. You can change it at any time." : "Every score starts at 0 until you confirm a skill. Choose any direction, you can change it at any time."}</p>
      {standings.slice(0, SHOWN).map(direction)}
      <details open={standings.findIndex(role => role.id === mission.pathId) >= SHOWN || undefined}><summary className="cursor-pointer py-4 underline">Show the other {standings.length - SHOWN} roles</summary>{standings.slice(SHOWN).map(direction)}</details>
      <div className="controls"><button className="solid" disabled={busy} onClick={() => save("preferences")}>Set preferences <ArrowRight size={16}/></button>
        <button onClick={() => setStep("evidence")}>Review contributions</button></div>
    </>}
    {step === "preferences" && <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      save("review",{...mission, engagement:data.get("engagement") as Mission["engagement"],
        cities:String(data.get("cities")).split(",").map(s => s.trim()).filter(Boolean),
        remoteOk:data.has("remote"), startFrom:String(data.get("start")) || null,
        enrollment:data.get("enrollment") as Mission["enrollment"],
        minMonthlyMad:Number(data.get("pay")) || null, qualification:data.get("degree") as Mission["qualification"]});
    }}>
      <p>I’ll flag unclear requirements. A degree is optional here, and your answer stays private.</p>
      <div className="mission-fields">
        <label>Looking for<select name="engagement" defaultValue={mission.engagement}><option value="internship">Internship</option><option value="job">Job</option></select></label>
        <label>Start date<input type="date" name="start" defaultValue={mission.startFrom ?? ""}/></label>
        <label>Monthly pay preference (MAD)<input name="pay" type="number" min={1} defaultValue={mission.minMonthlyMad ?? ""}/></label>
        <label>Highest completed degree<select name="degree" defaultValue={mission.qualification}>{Object.entries(degreeLabels).map(([id,label]) =>
          <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Current enrollment<select name="enrollment" defaultValue={mission.enrollment ?? "unknown"}>{Object.entries(studyLabels).map(([id,label]) =>
          <option key={id} value={id}>{label}</option>)}</select></label>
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
        ["Education",degreeLabels[mission.qualification]],["Enrolled",studyLabels[mission.enrollment ?? "unknown"]],["Search", "Morocco and authorized 42 offers"],
      ].map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      <p>Only a clear education mismatch rules a role out. I’ll keep uncertain cases separate for you to check.</p>
      <div className="controls"><button className="solid" disabled={busy} onClick={() => save("approve")}>{choice.approved ? "Confirm changes" : "Start my search"} <ArrowRight size={16}/></button>
        <button disabled={busy} onClick={() => save("preferences")}>Edit answers</button></div>
    </>}
    {error && <p role="alert">Couldn’t save. Check your answers and try again.</p>}
    {(choice.approved || choice.draft) && <button className="mt-6 text-sm underline" disabled={busy} onClick={() => save("cancel")}>Discard changes</button>}
  </section>;
}
