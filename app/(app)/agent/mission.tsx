"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { CareerPath, Evidence, PathSuggestion, Project } from "@/lib/contracts";
import type { PathPreferences } from "@/services/preferences";
import { degreeLabels, type Mission } from "@/lib/mission";
import { addManualEvidenceAction, setEvidenceStatusAction } from "../profile/actions";
import { ManualProjectForm } from "@/components/profile/project-import";
import { skillLabel } from "@/lib/mission";
import { missionAction } from "./actions";

export type GuideProps = { proposal?: Partial<Mission>; onClose?: () => void; choice: PathPreferences; rows: Evidence[]; projects: Project[];
  paths: readonly CareerPath[]; suggestions: PathSuggestion[]; skills: string[] };

export function Contributions({ rows, projects, skills }: Pick<GuideProps, "rows"|"projects"|"skills">) {
  const [result, add, saving] = useActionState(addManualEvidenceAction, null);
  const [busy, start] = useTransition();
  const [notice, setNotice] = useState("");
  const pending = rows.find(r => r.status === "proposed");
  const confirmed = rows.filter(r => r.status === "confirmed");
  return <div className="contributions">
    {confirmed.length > 0 && <p>Confirmed · {confirmed.map(r => r.skill).join(" / ")}</p>}
    {pending && <article className="proposal">
      <h3>Did you build this part of {projects.find(p => p.id === pending.projectId)?.name}?</h3>
      <p>{pending.claim}</p><small>{pending.skill} · {pending.sourceRef}</small>
      <div className="controls">{(["confirmed","rejected"] as const).map(status =>
        <button key={status} disabled={busy} onClick={() => start(async () => {
          const result = await setEvidenceStatusAction(pending.id,status);
          setNotice(result?.message ?? "");
        })}>{status === "confirmed" ? "Yes, I built it" : "No, leave it out"}</button>)}</div>
    </article>}
    <p role="status">{notice}</p>
    {projects.length ? <details open={!pending && !confirmed.length}>
      <summary>Add a contribution</summary>
      <form className="mission-fields" action={add}>
        <label>Project<select name="projectId">{projects.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
        <label>Skill<select name="skill">{skills.map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="wide">What did you personally implement?<input name="claim" placeholder="I wrote the HTTP request parser" required minLength={3} maxLength={300}/></label>
        <button className="solid" disabled={saving}>Confirm contribution</button>
        <p role="status">{result?.message}</p>
      </form>
    </details> : <ManualProjectForm/>}
    <Link href="/profile">Review all projects and import skills ↗</Link>
  </div>;
}

export function MissionGuide({ choice, rows, projects, paths, suggestions, skills, onClose, proposal }: GuideProps) {
  const [step, setStep] = useState<"evidence"|"direction"|"preferences"|"review">(
    proposal ? "review" : choice.draft?.step ?? (choice.approved || (rows.some(r => r.status === "confirmed") && !rows.some(r => r.status === "proposed")) ? "direction" : "evidence"));
  const [mission, set] = useState<Mission>(choice.draft?.mission ?? {
    ...choice.preferences, pathId: choice.pathId ?? suggestions[0].pathId, qualification: choice.qualification ?? "unknown", ...proposal,
  });
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  const [closed, close] = useState(false);
  const title = (id: string) => paths.find(p => p.id === id)?.title;
  const support = (id: string) => rows.filter(row => row.status === "confirmed" &&
    paths.find(p => p.id === id)?.coreSkills.includes(row.skill))
    .map(row => skillLabel(row.skill) + " · " + (projects.find(p => p.id === row.projectId)?.name ?? row.sourceRef));
  function save(next: "preferences"|"review"|"approve"|"cancel", value = mission) {
    start(async () => {
      const ok = await missionAction(next === "approve" ? { action: next, mission: value } :
        next === "cancel" ? { action: next } : { action:"draft", draft:{step: next,mission:value} }).catch(() => false);
      setError(!ok);
      if (ok) {
        set(value);
        if (next === "cancel" && !choice.approved) {
          set({ ...choice.preferences, pathId: choice.pathId ?? suggestions[0].pathId, qualification: choice.qualification ?? "unknown" });
          setStep("direction");
        } else if (next === "approve" || next === "cancel") { close(true); onClose?.(); }
        else setStep(next);
      }
    });
  }
  if (closed) return <Link className="solid" href="/agent">Return to briefing</Link>;
  const labels = { evidence:"What did you build?", direction:"Where should we focus?", preferences:"What should I look for?", review:"Does this sound right?" };
  return <section className="guide" id="mission-setup" tabIndex={-1}>
    <div className="micro">Your mission / 0{Object.keys(labels).indexOf(step)+1} of 04</div>
    <h1>{labels[step]}</h1>
    {step === "evidence" && <>
      <p>Start with one project. I’ll use only the work you confirm to suggest a direction.</p>
      <Contributions {...{rows,projects,skills}}/>
      <div className="controls"><button className="solid" onClick={() => setStep("direction")}>Explore directions <ArrowRight size={16}/></button>
      <Link href="/connections">Connect accounts</Link></div>
    </>}
    {step === "direction" && <>
      <p>{support(suggestions[0].pathId).length ? "Here’s where your confirmed work points. Choose the direction you want me to prioritize." : "These are starting points. You can choose a different direction at any time."}</p>
      {suggestions.map(s => <button key={s.pathId} className="direction" aria-pressed={mission.pathId === s.pathId}
        onClick={() => set({...mission,pathId:s.pathId})}>
        <span className="micro">{s.label}</span><strong>{title(s.pathId)}</strong>
        <span>{support(s.pathId).join(" / ") || s.clarifyingQuestion}</span>
        <small>{s.uncertainty}</small>{mission.pathId === s.pathId && <Check size={20}/>}
      </button>)}
      <div className="mission-fields"><label>All directions<select value={mission.pathId} onChange={e => set({...mission,pathId:e.target.value})}>
        {paths.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label></div>
      <div className="controls"><button className="solid" disabled={busy} onClick={() => save("preferences")}>Set preferences <ArrowRight size={16}/></button>
        <button onClick={() => setStep("evidence")}>Review contributions</button></div>
    </>}
    {step === "preferences" && <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      save("review",{...mission, engagement:data.get("engagement") as Mission["engagement"],
        cities:String(data.get("cities")).split(",").map(s => s.trim()).filter(Boolean),
        remoteOk:data.has("remote"), startFrom:String(data.get("start")) || null,
        minMonthlyMad:Number(data.get("pay")) || null, qualification:data.get("degree") as Mission["qualification"]});
    }}>
      <p>I’ll flag unclear requirements. A degree is optional here, and your answer stays private.</p>
      <div className="mission-fields">
        <label>Looking for<select name="engagement" defaultValue={mission.engagement}><option value="internship">Internship</option><option value="job">Job</option></select></label>
        <label>Preferred cities<input name="cities" defaultValue={mission.cities.join(", ")} placeholder="Rabat, Casablanca" maxLength={800}/></label>
        <label>Start date<input type="date" name="start" defaultValue={mission.startFrom ?? ""}/></label>
        <label>Monthly pay preference (MAD)<input name="pay" type="number" min={1} defaultValue={mission.minMonthlyMad ?? ""}/></label>
        <label>Highest completed degree<select name="degree" defaultValue={mission.qualification}>{Object.entries(degreeLabels).map(([id,label]) =>
          <option key={id} value={id}>{label}</option>)}</select></label>
        <label><input name="remote" type="checkbox" defaultChecked={mission.remoteOk}/> Open to remote work</label>
      </div>
      <div className="controls"><button className="solid" disabled={busy}>Preview mission <ArrowRight size={16}/></button>
        <button type="button" onClick={() => setStep("direction")}>Change direction</button></div>
    </form>}
    {step === "review" && <>
      {choice.approved && <p>Current search · {title(choice.pathId ?? "")} · {choice.preferences.engagement} · {choice.preferences.cities.join(", ") || "Any city"}</p>}
      <p>I’ll look for {mission.engagement === "internship" ? "an internship" : "a job"} in {title(mission.pathId)?.toLowerCase()}, prioritizing {mission.cities.join(", ") || "any city"}{mission.remoteOk && " and remote opportunities"}.</p>
      <dl>{[
        ["Direction",title(mission.pathId)],["Evidence",support(mission.pathId).join(" / ") || "No confirmed core skills yet"],
        ["Available",mission.startFrom ?? "Flexible"],["Pay",mission.minMonthlyMad ? mission.minMonthlyMad+" MAD/month" : "Flexible"],
        ["Education",degreeLabels[mission.qualification]],["Search", "Morocco and authorized 42 offers"],
      ].map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      <p>Only a clear degree mismatch rules a role out. I’ll keep uncertain cases separate for you to check.</p>
      <div className="controls"><button className="solid" disabled={busy} onClick={() => save("approve")}>{choice.approved ? "Confirm changes" : "Start my search"} <ArrowRight size={16}/></button>
        <button disabled={busy} onClick={() => save("preferences")}>Edit answers</button></div>
    </>}
    {error && <p role="alert">Couldn’t save. Check your answers and try again.</p>}
    {(choice.approved || choice.draft) && <button className="mt-6 text-sm underline" disabled={busy} onClick={() => save("cancel")}>Discard changes</button>}
  </section>;
}
