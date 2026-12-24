"use client";
import {useActionState,useState} from "react";
import Link from "next/link";
import {recordChoice} from "@/app/(app)/career-actions";
import type {Decision,Goal} from "@/lib/career";
import {skillLabel} from "@/lib/skills";

/** Saves, then the side panel reads the next steps again: they change with every offer and goal. */
const choose:typeof recordChoice=async(last,form)=>{const message=await recordChoice(last,form);window.dispatchEvent(new Event("career-change"));return message;};

export function Tracker({jobId,entry}:{jobId:string;entry?:Decision}){
  const [stage,setStage]=useState<string>(entry?.stage??"saved");
  const [message,submit,busy]=useActionState(choose,"");
  return <form action={submit} className="record">
    <input type="hidden" name="jobId" value={jobId}/>
    <label>Status<select name="stage" value={stage} onChange={e=>setStage(e.target.value)}>
      {["saved","applied","interview","offer","accepted","rejected","withdrawn"].map(s=><option key={s} value={s}>{s==="saved"&&!entry?"Save for later":s[0].toUpperCase()+s.slice(1)}</option>)}
    </select></label>
    {["saved","applied","interview","offer"].includes(stage)&&<label>{stage==="saved"?"Remind me to apply on":"Remind me to contact them on"}<input type="date" name="followUp" defaultValue={entry?.followUp??""}/></label>}
    <button disabled={busy} className="solid">{busy?"Saving…":entry?"Save changes":"Track this offer"}</button>
    {entry&&<button disabled={busy} name="operation" value="remove" className="underline">Stop tracking</button>}
    <span role="status">{message==="Saved"?<>Saved. Only you see it. <Link className="underline" href="/applications">View applications</Link></>:message}</span>
  </form>;
}
/** One tap saves the offer. The status and the day to follow up are further down the page. */
export function TrackButton({jobId,tracked}:{jobId:string;tracked:boolean}){
  const [message,submit,busy]=useActionState(choose,"");
  if(tracked)return <span role="status"><strong className="font-semibold">Saved.</strong> <a href="#application" className="underline underline-offset-4">Update your status</a></span>;
  return <form action={submit}><input type="hidden" name="jobId" value={jobId}/><input type="hidden" name="stage" value="saved"/>
    <button disabled={busy} className="min-h-11 underline underline-offset-4">{busy?"Saving…":"Track this offer"}</button>{message&&message!=="Saved"&&<span role="alert"> {message}</span>}</form>;
}
export function GoalForm({skills,goal}:{skills:string[];goal:Goal|null}){
  const [message,submit,busy]=useActionState(choose,"");
  return <form action={submit} className="record">
    <label>Priority skill<select name="skill" defaultValue={goal?.skill??""}><option value="">Automatic</option>{skills.map(skill=><option key={skill} value={skill}>{skillLabel(skill)}</option>)}</select></label>
    <label>Target date<input type="date" name="targetDay" defaultValue={goal?.targetDay??""}/></label>
    <button className="solid" disabled={busy}>{busy?"Saving…":"Save goal"}</button><span role="status">{message}</span>
  </form>;
}
