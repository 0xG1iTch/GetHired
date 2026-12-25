"use client";

import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, ArrowDown, MailX, Send} from "lucide-react";
import {ScoreRing} from "@/components/ui/score-ring";
import {people, type Person} from "./people";
import {ARRIVED, at, LANE, tags, World, WORLD} from "./world";

const chapters = [
  {label:"You", title:"Which one", accent:"sounds like you?", body:"Four people, the same problem. Pick yours and scroll.", next:"That's me"},
  {label:"Silence", title:"You apply.", accent:"Nobody answers.", body:"No reply also means no reason. So you change your CV again, send ten more, and still don't know what was missing.", next:"Why no reply?"},
  {label:"Decode", title:"Start with", accent:"the job title.", body:"Companies keep giving the same work new names. GetHired tells you in plain words what the job is, so you know if it's for you.", next:"Is it for me?"},
  {label:"Compare", title:"See what you have,", accent:"and what's missing.", body:"The offer is compared with projects you confirm yourself. You see which skills you can prove, and which one to learn next.", next:"What do I learn?"},
  {label:"Learn", title:"Learn that", accent:"one thing.", body:"Your roadmap gives you the next skill, a project worth showing and free resources. When your skills change, your score does too.", next:"Who did it before?"},
  {label:"Ask", title:"Someone from 1337", accent:"was there before.", body:"Read how they applied, what they were asked and what they would do differently. They choose what to share, and can stay anonymous.", next:"I'm ready"},
  {label:"Send", title:"Now send it", accent:"with proof.", body:"Your CV fits one page, with the right projects first. Your message is drafted. You check it and send it, then follow every answer in one place.", next:"Ask the agent"},
];
/** Where the folder stands in each chapter, and where each chapter begins on the road. */
const stops=[2.2,10.8,15.6,24.9,27.6,31.6,38.7], begins=[0,6.4,13,17,26,29.5,35.2], end=99;
/** The folder slows down near a stop and never stands still, so every bit of scroll does something. */
const spot=(progress:number)=>{
  const t=progress*(stops.length-1), i=Math.min(stops.length-2,Math.floor(t)), f=t-i;
  return stops[i]+(stops[i+1]-stops[i])*(f+f*f*(3-2*f))/2;
};
/** The fit grows with each skill that lands: three you have, then the one you learned. */
const fits=[0,24,47,71,88];

/** The student's work, drawn by Mohamed: it crosses the whole story. */
function Folder(){
  return <svg className="folder" data-from={ARRIVED} viewBox="0 -46 220 260" aria-hidden="true"><g stroke="#282828" strokeWidth="2.4" strokeLinejoin="round">
    <path d="M8 152 104 207 213 145 117 90Z" fill="#141414" opacity=".65" stroke="none"/>
    <path d="M18 36 59 12 73 18 177 -41 177 92 18 184Z" fill="#f15534"/>
    {[0,1,2].map(i=><g key={i} transform={`translate(${i*12+25} ${i*10+23}) skewY(-30)`}>
      <path d="M0 0H138L151 13V115H0Z" fill="#f3f2ec"/>
      <path d="M12 14H69M12 24H116M12 34H95" strokeWidth="3"/>
    </g>)}
    <path d="M18 184 48 86 209-7 179 91Z" fill="#f15534"/>
    <path d="M18 184 18 53 48 86Z" fill="#b3b3af"/>
    <text x="65" y="160" transform="skewY(-30)" fontSize="36" fontWeight="750" stroke="none" fill="#282828">1337</text>
  </g></svg>;
}

/** A note on the drawing: one feature of the app, shown where it helps on the road. With no place of its own, it follows the folder. */
function Note({from,to,place,feature,kind,children}:{from:number;to:number;place?:[number,number,number];feature:string;kind?:string;children:React.ReactNode}){
  const [left,top]=place?at(...place):[0,0];
  return <div className="sign" data-kind={kind} data-follow={!place||undefined} data-from={from} data-to={to} style={place&&{"--sx":left.toFixed(1),"--sy":top.toFixed(1)} as React.CSSProperties}>
    <div className="sheet"><small className="feature">{feature}</small>{children}</div></div>;
}
function Notes({landed,person}:{landed:number;person:Person}){
  return <>
    {tags.map(({name,at:[left,top]},i)=><div key={name} className="sign" data-kind="tag" data-from={[6.4,8.6,10.6][i]} data-to={13} style={{"--sx":left.toFixed(1),"--sy":top.toFixed(1)} as React.CSSProperties}><div className="sheet"><MailX size={15}/><b>{name}</b><span>No reply</span></div></div>)}
    <Note from={13} to={17} place={[13.75,1,2.5]} feature="Job titles in plain words"><p className="wrote" data-from={14.4}>{person.title}</p><strong className="late" data-from={14.4}>{person.plain}</strong></Note>
    <Note from={17} to={26} feature="Fit score" kind="score"><ScoreRing value={fits[Math.min(3,landed)]} label="Example fit"/><p><b>{Math.min(3,landed)} of 4 skills, with proof.</b> How much of the offer you cover, never your chance of being hired.</p></Note>
    <Note from={26} to={29.5} feature="Career roadmap" kind="score"><ScoreRing value={fits[landed]} label="Example fit after learning"/><p><b>Build this.</b> {person.build}</p></Note>
    <Note from={29.8} to={33.4} place={[33.2,1.7,1.3]} feature="1337 stories"><blockquote>{person.asked}</blockquote><small>A 1337 student, anonymous</small></Note>
    <Note from={33.6} to={35.2} place={[37.2,2.1,3.7]} feature="Company page"><p><b>Who can open the door?</b> Go to the people you know there on LinkedIn, then to 1337 people.</p></Note>
    <Note from={35.4} to={37.8} place={[37.2,.3,3.7]} feature="My CV"><p><b>One page for this offer.</b> Your best projects first, and a list of what to fix.</p></Note>
    <Note from={ARRIVED} to={end} place={[40.6,.3,3.7]} feature="My applications" kind="sent"><p><Send size={16}/><b>Sent today</b></p><span>Your message, in the right language</span><span>A reminder to follow up</span></Note>
  </>;
}

export function SearchStory({who, choose}:{who:Person; choose:(id:string)=>void}){
  const root=useRef<HTMLElement>(null);
  const live=useRef(false); // the school rises when the visitor arrives
  const [step,setStep]=useState(0), [landed,setLanded]=useState(0);
  const chapter=chapters[step];
  /** Walks the folder to one moment of the story. The camera, the city, the notes and the words all follow its place on the road. */
  function look(progress:number){
    const x=spot(progress), [cx,cy]=at(x,LANE), section=root.current!, style=section.style;
    style.setProperty("--cx",cx.toFixed(1)); style.setProperty("--cy",cy.toFixed(1));
    style.setProperty("--hop",Math.abs(Math.sin(x*2)).toFixed(3)); style.setProperty("--walk",((x-stops[0])/(stops[6]-stops[0])).toFixed(4));
    for(const part of section.querySelectorAll<HTMLElement|SVGElement>("[data-from]")) part.toggleAttribute("data-up",live.current&&x>=Number(part.dataset.from)&&x<Number(part.dataset.to??end));
    setStep(begins.findLastIndex((from)=>x>=from)); setLanded(section.querySelectorAll(".lands").length-section.querySelectorAll(".built:not([data-up]) .lands").length);
  }
  useEffect(()=>{
    const section=root.current!;
    const mast=document.querySelector(".landing .mast");
    let frame=0, shown=-1, target=0, rose=false;
    /** The camera follows the scroll with a little weight. */
    function glide(){
      shown=shown<0||Math.abs(target-shown)<.0004?target:shown+(target-shown)*.24;
      look(shown);
      frame=shown===target?0:requestAnimationFrame(glide);
    }
    function sync(){
      frame=0;
      mast?.classList.toggle("compact",window.scrollY>100);
      const span=section.offsetHeight-section.firstElementChild!.clientHeight;
      const top=section.getBoundingClientRect().top;
      if(top<innerHeight*.6)live.current=true;
      if(span<=1){look(Number(section.dataset.scene)/(chapters.length-1));return}
      const progress=Math.max(0,Math.min(1,-top/span));
      section.style.setProperty("--read",String(progress));
      target=progress; if(target!==shown||live.current!==rose){rose=live.current;glide();}
    }
    function request(){cancelAnimationFrame(frame);frame=requestAnimationFrame(sync)}
    sync();
    window.addEventListener("scroll",request,{passive:true});
    window.addEventListener("resize",request);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",request);
      window.removeEventListener("resize",request);
    };
  },[]);
  function go(index:number){
    const section=root.current!;
    const span=section.offsetHeight-section.firstElementChild!.clientHeight;
    if(span<=1){look(index/(chapters.length-1));return}
    window.scrollBy({top:section.getBoundingClientRect().top+span*index/(chapters.length-1)});
  }
  return <section id="how" ref={root} aria-label="How it works" data-scene={step}>
    <div className="story-frame">
      <div className="story-stage" aria-hidden="true">
        <div className="world" style={{"--w":WORLD.width,"--h":WORLD.height} as React.CSSProperties}><World person={who} index={people.indexOf(who)}/></div>
        <div className="world notes" style={{"--w":WORLD.width,"--h":WORLD.height} as React.CSSProperties}><Notes landed={landed} person={who}/></div>
        <Folder/>
      </div>
      <div className="wrap">
        <div className="story-label micro"><span>01 / How it works</span><span>Fictional example</span></div>
        <div className="story-copy" aria-live="polite" aria-atomic="true"><div key={step}>
          <h2>{chapter.title}<br/><em>{chapter.accent}</em></h2>
          <p>{chapter.body}</p></div>
          {step===0&&<div className="voices" role="group" aria-label="Which one sounds like you?">{people.map((p)=>
            <button type="button" key={p.id} aria-pressed={p.id===who.id} onClick={()=>choose(p.id)}><b>{p.who}</b><span>{p.voice}</span></button>)}</div>}
        </div>
        <div className="story-controls">
          <nav aria-label="Story chapters">{chapters.map((item,i)=>
            <button type="button" key={item.label} className="micro" aria-label={item.label} aria-current={i===step?"step":undefined} onClick={()=>go(i)}>0{i+1} <span>{item.label}</span></button>)}</nav>
          <div>
            <button type="button" disabled={!step} aria-label="Previous chapter" onClick={()=>go(step-1)}><ArrowLeft size={18}/></button>
            {step===chapters.length-1?<a href="#agent">{chapter.next}<ArrowDown size={17}/></a>:
              <button type="button" onClick={()=>go(step+1)}>{chapter.next}<ArrowRight size={17}/></button>}
          </div>
        </div>
      </div>
    </div>
  </section>;
}
