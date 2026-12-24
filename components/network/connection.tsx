"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pendingSave } from "@/lib/delivery";
import { Outbox, type Result } from "./outbox";
import { delay, protectedFetch } from "./transport";

let current: {owner:string;queue:Outbox} | undefined;
export async function queueChoice(form:FormData):Promise<Result> {
  if (!current) return {message:"Wait for the page to finish loading, then save again."};
  try { return await current.queue.save(pendingSave(current.owner,form)); }
  catch { return {message:"Unable to save. Check the details and try again."}; }
}

export function Connection({owner}:{owner:string}) {
  const router=useRouter();
  const [offline,setOffline]=useState(false);
  const [queued,setQueued]=useState(0);
  const [waiting,setWaiting]=useState(0);
  const [warning,warn]=useState("");
  useEffect(()=>{
    const controller = new AbortController();
    const {signal}=controller;
    const raw=window.fetch;
    const send:typeof fetch=(input,init)=>raw.call(window,input,init);
    let probe:Promise<boolean>|undefined;
    const reachable=()=>probe ??= send("/api/health",{cache:"no-store",signal:AbortSignal.any([signal,AbortSignal.timeout(5000)])})
      .then(async response => response.ok && (await response.json()).status === "ok").catch(()=>false)
      .finally(()=>{probe=undefined;});
    const update=()=>setOffline(!navigator.onLine);
    update();
    window.addEventListener("online",update,{signal});
    window.addEventListener("offline",update,{signal});
    const wrapped=protectedFetch(owner,send,signal,{
      online:()=>navigator.onLine, reachable, pause:delay, warn, waiting:n=>setWaiting(v=>v+n),
    });
    window.fetch=wrapped;
    const queue=new Outbox(owner,signal,{
      pause:delay, count:setQueued, warn,
      send:async item=>{
        if (!navigator.onLine && !await reachable()) throw new TypeError("Offline");
        return send("/api/career/sync",{method:"POST",cache:"no-store",redirect:"error",
          headers:{"Content-Type":"application/json"},body:JSON.stringify(item),
          signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});
      },
      changed:()=>{window.dispatchEvent(new Event("career-change"));router.refresh();},
    });
    current={owner,queue};
    const confirmOnline=(event:SubmitEvent)=>{
      if (navigator.onLine || !(event.target instanceof HTMLFormElement)) return;
      const button=event.submitter;
      if (event.target.matches("[data-online-only]") || button?.matches('[value="publish"],[value="approve"]') ||
          (event.target.matches('[data-use="story"]') && new FormData(event.target).get("shown")!=="me")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        warn("Reconnect and confirm this action again. Nothing was submitted.");
      }
    };
    document.addEventListener("submit",confirmOnline,{capture:true,signal});
    return ()=>{
      controller.abort();
      if (window.fetch===wrapped) window.fetch=raw;
      if (current?.queue===queue) current=undefined;
    };
  },[owner,router]);
  useEffect(()=>{
    if (!waiting) return;
    const leave=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener("beforeunload",leave);
    return ()=>window.removeEventListener("beforeunload",leave);
  },[waiting]);
  if (!offline && !waiting && !queued && !warning) return null;
  return <aside role="status" className="fixed left-1/2 top-3 z-[100] flex w-max max-w-[94vw] -translate-x-1/2 items-center gap-3 border border-foreground bg-background px-4 py-2 text-sm text-foreground shadow-sm">
    <span className="size-2 shrink-0 bg-primary" aria-hidden="true"/>
    <div>{offline ? "Offline · waiting for connection" : queued+waiting ? "Syncing changes…" : ""}
      {queued>0 && <div>{queued} career {queued===1?"change":"changes"} pending</div>}
      {waiting>0 && <div>{waiting} waiting · keep this tab open</div>}
      {warning && <div>{warning} <button className="underline" onClick={()=>warn("")}>Dismiss</button></div>}</div>
  </aside>;
}
