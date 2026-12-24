"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowLeft,ArrowRight,ArrowUpRight,X} from "lucide-react";
import "./tour.css";

/** Real screens in the order a student uses them (UX-87). The student, the offers and the companies in them are fictional. Take them again when these pages change. */
export const steps=[
  ["skills","Show your skills","The app finds skills in your projects. You confirm the ones you really used."],
  ["offers","See which offers fit","The best fit comes first, with what you show and what you don't show yet."],
  ["offer","Open an offer","See what your score is made of, before you spend an hour applying."],
  ["learn","Learn what is missing","One skill at a time, with something real to build."],
  ["prepare","Prepare the interview","Read what other students were asked, then practise for this role."],
  ["cv","Adapt your CV","Your own words, in the best order for the role, on one page."],
  ["applications","Follow your applications","Each one has a status and a day to come back to it."],
] as const;

const Screen=({file,alt="",hidden}:{file:string;alt?:string;hidden?:boolean})=><picture hidden={hidden}>
  <source media="(max-width:760px)" srcSet={`/tour/${file}-phone.webp`} width={780} height={1120}/>
  <img src={`/tour/${file}-wide.webp`} alt={alt} width={1560} height={990}/>
</picture>;

export function Tour(){
  const [at,go]=useState(0),[file,title,text]=steps[at],last=at===steps.length-1;
  return <div className="walk">
    <header><div><h2>How you use GetHired</h2><p>Real screens, with a fictional student and fictional offers</p></div>
      <button className="end-tour" aria-label="Close the tour" onClick={e=>e.currentTarget.closest("dialog")?.close()}><X size={20}/></button></header>
    <ol>{steps.map(([key,name],i)=><li key={key}><button aria-current={i===at?"step":undefined} onClick={()=>go(i)}><span>{i+1}</span>{name}</button></li>)}</ol>
    <figure><Screen key={file} file={file} alt={`The app's screen for this step: ${title}`}/>
      <figcaption><p aria-live="polite" aria-atomic="true"><b>{at+1} of {steps.length}. {title}</b>{text}</p>
        <div>{last&&<Link className="pill start" href="/sign-in">Check where I stand <ArrowUpRight/></Link>}
          <button disabled={at===0} aria-label="Back" onClick={()=>go(at-1)}><ArrowLeft size={18}/></button>
          <button onClick={()=>go(last?0:at+1)}>{last?"Start again":<>Next <ArrowRight size={18}/></>}</button></div></figcaption></figure>
    {!last&&<Screen key={steps[at+1][0]} file={steps[at+1][0]} hidden/>}
  </div>;
}
