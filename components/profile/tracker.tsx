"use client";
import {useActionState,useState} from "react";
import Link from "next/link";
import {queueChoice} from "@/components/network/connection";
import {trackOffer} from "@/app/(app)/applications/actions";
import type {Decision,Goal} from "@/lib/career";
import {skillLabel} from "@/lib/skills";

/** Saves, then the side panel reads the next steps again: they change with every offer and goal. */
const choose=async(_last:string,form:FormData)=>(await queueChoice(form)).message;
const track:typeof trackOffer=async(last,form)=>{
  if (form.get("operation")!=="remove") return queueChoice(form);
  const result=await trackOffer(last,form);
  window.dispatchEvent(new Event("career-change"));
  return result;
};

/** `tell`: this application has a result and no story yet, as the page knew it. After a save, the save's own answer counts (UX-88). */
export function Tracker({jobId,entry,tell}:{jobId:string;entry?:Decision;tell?:boolean}){
  const [stage,setStage]=useState<string>(entry?.stage??"saved");
  const [saved,submit,busy]=useActionState(track,{message:""}),{message}=saved;
  return <><form action={submit} className="record">
    <input type="hidden" name="jobId" value={jobId}/>
    <label>Status<select name="stage" value={stage} onChange={e=>setStage(e.target.value)}>
      {["saved","applied","interview","offer","accepted","rejected","withdrawn"].map(s=><option key={s} value={s}>{s==="saved"&&!entry?"Save for later":s[0].toUpperCase()+s.slice(1)}</option>)}
    </select></label>
    {["saved","applied","interview","offer"].includes(stage)&&<label>{stage==="saved"?"Remind me to apply on":"Remind me to contact them on"}<input type="date" name="followUp" defaultValue={entry?.followUp??""}/></label>}
    <button disabled={busy} className="solid">{busy?"Saving…":entry||message==="Saved"?"Save changes":"Track this offer"}</button>
    {entry&&<button disabled={busy} name="operation" value="remove" className="underline">Stop tracking</button>}
    <span role="status">{message==="Saved"?<><b className="text-[var(--have)]">✓ Saved.</b> Only you see it. <Link className="underline" href="/applications">View applications</Link></>:message}</span>
  </form>
  <div role="status">{(message==="Saved"?saved.tell:tell)&&<p className="mb-4"><Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`/stories/new?offer=${encodeURIComponent(jobId)}`}>Write down what they asked</Link>
    <span className="block text-sm text-muted-foreground">Your notes are ready for your next interview. Only you see them, unless you choose to share.</span></p>}</div></>;
}
/** One tap saves the offer. The status and the day to follow up are further down the page. */
export function TrackButton({jobId,tracked}:{jobId:string;tracked:boolean}){
  const [message,submit,busy]=useActionState(choose,"");
  if(tracked)return <span role="status"><strong className="font-semibold">Saved.</strong> <a href="#application" className="underline underline-offset-4">Update your status</a></span>;
  return <form action={submit} data-use="track"><input type="hidden" name="jobId" value={jobId}/><input type="hidden" name="stage" value="saved"/>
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
