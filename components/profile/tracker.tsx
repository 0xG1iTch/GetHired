"use client";
import {useActionState,useState} from "react";
import Link from "next/link";
import {recordChoice} from "@/app/(app)/career-actions";
import type {Decision,Goal} from "@/lib/career";
import {skillLabel} from "@/lib/skills";

export function Tracker({jobId,entry}:{jobId:string;entry?:Decision}){
  const [stage,setStage]=useState<string>(entry?.stage??"saved");
  const [message,submit,busy]=useActionState(recordChoice,"");
  return <form action={submit} className="record">
    <input type="hidden" name="jobId" value={jobId}/>
    <label>Stage<select name="stage" value={stage} onChange={e=>setStage(e.target.value)}>
      {["saved","applied","interview","offer","accepted","rejected","withdrawn"].map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}
    </select></label>
    {["saved","applied","interview","offer"].includes(stage)&&<label>Follow up<input type="date" name="followUp" defaultValue={entry?.followUp??""}/></label>}
    <button disabled={busy} className="solid">{busy?"Saving…":entry?"Update":"Track this offer"}</button>
    {entry&&<button disabled={busy} name="operation" value="remove" className="underline">Stop tracking</button>}
    <span role="status">{message==="Saved"?<Link className="underline" href="/applications">View applications</Link>:message}</span>
  </form>;
}
export function GoalForm({skills,goal}:{skills:string[];goal:Goal|null}){
  const [message,submit,busy]=useActionState(recordChoice,"");
  return <form action={submit} className="record">
    <label>Priority skill<select name="skill" defaultValue={goal?.skill??""}><option value="">Automatic</option>{skills.map(skill=><option key={skill} value={skill}>{skillLabel(skill)}</option>)}</select></label>
    <label>Target date<input type="date" name="targetDay" defaultValue={goal?.targetDay??""}/></label>
    <button className="solid" disabled={busy}>{busy?"Saving…":"Save goal"}</button><span role="status">{message}</span>
  </form>;
}
