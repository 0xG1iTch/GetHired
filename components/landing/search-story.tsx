"use client";

import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, ArrowDown} from "lucide-react";

const chapters = [
  {label:"Search", title:"So many roles.", accent:"Where to start?", body:"You’ve finished 1337. Every tab is another job or internship. Three look promising, so you start filling out the forms.", next:"Check requirements"},
  {label:"Barrier", title:"Two forms.", accent:"One dead end.", body:"Both ask for a degree you don’t have. You’ve spent an evening applying. Nobody has asked what you can do.", next:"Check my options"},
  {label:"Skills", title:"What can", accent:"you show?", body:"Your agent brings together your 42 coursework, GitHub and past experience. You confirm which parts you did yourself.", next:"See the match"},
  {label:"Match", title:"Start with", accent:"Atlas Labs.", body:"You’ve fixed bugs and written tests. This team needs both. A 1337 student worked here before. Ask about eligibility since the listing doesn’t mention degrees.", next:"Prepare for the interview"},
  {label:"Practice", title:"Your first", accent:"interview.", body:"Suppose the team calls. Your agent picks a question based on the role and the work you confirmed. Try answering it out loud.", next:"Try the agent"},
];

function Portfolio(){
  return <g className="portfolio" stroke="#282828" strokeWidth="2.4" strokeLinejoin="round">
    <path d="M8 152 104 207 213 145 117 90Z" fill="#141414" opacity=".65" stroke="none"/>
    <path d="M18 36 59 12 73 18 177 -41 177 92 18 184Z" fill="#f15534"/>
    {[0,1,2].map(i=><g key={i} transform={`translate(${i*12+25} ${i*10+23}) skewY(-30)`}>
      <path d="M0 0H138L151 13V115H0Z" fill="#f3f2ec"/>
      <path d="M12 14H69M12 24H116M12 34H95" strokeWidth="3"/>
    </g>)}
    <path d="M18 184 48 86 209-7 179 91Z" fill="#f15534"/>
    <path d="M18 184 18 53 48 86Z" fill="#b3b3af"/>
    <text x="65" y="160" transform="skewY(-30)" fontSize="36" fontWeight="750" stroke="none" fill="#282828">1337</text>
  </g>;
}

function Plot({step}:{step:number}){
  return <svg className="story-plot" viewBox="0 0 640 430" aria-hidden="true">
    <defs>
      <pattern id="isometric" width="64" height="34" patternUnits="userSpaceOnUse">
        <path d="M0 0 64 34M64 0 0 34" stroke="#b3b3af" opacity=".18" fill="none"/>
      </pattern>
    </defs>
    <rect width="640" height="430" fill="url(#isometric)"/>
    <path d="M0 12H24M12 0V24M616 12H640M628 0V24M0 418H24M12 406V430M616 418H640M628 406V430" stroke="currentColor"/>
    <g className="wire" fill="none" stroke="#f15534" strokeWidth="3">
      <path d="M124 276 233 334 382 254 492 313" strokeDasharray="5 6"/>
      <path className="route" pathLength="1" d="M124 276 233 334 382 254 492 313"/>
      <circle r="6" cx="233" cy="334" fill="#f15534"/>
    </g>
    <Portfolio/>
    <text x="126" y="372" className="blueprint" textAnchor="middle">YOUR WORK</text>
    <g className="openings">
      {["Software intern","Data analyst","Junior developer"].map((name,i)=>
        <g key={name} transform={`translate(315 ${54+i*113})`}>
          <g className="opening">
            <path fill={step===1 && i<2?"#f15534":"#f3f2ec"} d="M0 0H280L302 22V94H0Z"/>
            <path fill="#282828" opacity=".33" d="M280 0V22H302Z"/>
            <text x="16" y="38" fontSize="27" fontWeight="590" fill="#282828">{name}</text>
            <text x="16" y="72" fontSize="20" fill="#282828">{step===0?["Cedar Tech","North Stack","Atlas Labs"][i]:["×  Bachelor’s required","×  Master’s required","?  No degree listed"][i]}</text>
          </g>
        </g>)}
    </g>
    <g className="document">
      <path fill="#f3f2ec" d="M0 0H270L298 28V275H0Z"/>
      <path fill="#b3b3af" d="M270 0V28H298Z"/>
      <g fill="#282828">
        <text x="20" y="36" className="blueprint">ATLAS LABS</text>
        <text x="20" y="82" fontSize="30" fontWeight="600">Junior Developer</text>
        <path d="M20 103H278M20 151H278M20 199H278" stroke="#b3b3af"/>
        <text x="20" y="135">Debugging</text><text x="250" y="135">✓</text>
        <text x="20" y="182">Testing</text><text x="250" y="182">✓</text>
        <text x="20" y="241" fontWeight="600">No degree listed</text>
      </g>
    </g>
    <g className="barrier" stroke="#f15534" strokeWidth="4">
      <path d="M282 50V356M262 50H302M262 356H302"/>
      <rect x="257" y="281" width="50" height="50" fill="#282828"/>
      <path d="M270 294l24 24m0-24-24 24"/>
    </g>
    <g className="proof">
      {["42  →  Team projects","GitHub  →  Bug fixes","You  →  Wrote tests"].map((s,i)=>
        <g key={s} transform={`translate(302 ${70+i*102})`}>
          <rect width="315" height="76" fill={i===2?"#f15534":"#f3f2ec"}/>
          <text x="19" y="47" fill="#282828" fontSize="25" fontWeight="550">{s}</text>
        </g>)}
    </g>
    <g className="history">
      <rect x="294" y="330" width="326" height="53" fill="#f15534"/>
      <text x="457" y="364" fill="#282828" textAnchor="middle" fontWeight="600">Past 1337 hire</text>
    </g>
    <g className="question">
      <path fill="#f3f2ec" d="M235 70H618V310H315L261 350V310H235Z"/>
      <g fill="#282828">
        <text x="260" y="111" className="blueprint">ATLAS LABS / PRACTICE</text>
        <text x="260" y="167" fontSize="30" fontWeight="570">How did you know
          <tspan x="260" dy="38">your fix worked?</tspan>
        </text>
        <g className="blueprint" textAnchor="middle">
          <rect x="260" y="235" width="129" height="48" fill="#f15534"/>
          <text x="324" y="266">BUG</text>
          <rect x="398" y="235" width="195" height="48" fill="#f15534"/>
          <text x="495" y="266">TEST PASSED</text>
        </g>
      </g>
    </g>
  </svg>;
}

export function SearchStory(){
  const root=useRef<HTMLElement>(null);
  const [step,setStep]=useState(0);
  const chapter=chapters[step];
  useEffect(()=>{
    const section=root.current!;
    const mast=document.querySelector(".landing .mast");
    let frame=0;
    function sync(){
      frame=0;
      mast?.classList.toggle("compact",window.scrollY>100);
      const span=section.offsetHeight-section.firstElementChild!.clientHeight;
      if(span<=1)return;
      const progress=Math.max(0,Math.min(1,-section.getBoundingClientRect().top/span));
      section.style.setProperty("--read",String(progress));
      setStep(Math.round(progress*(chapters.length-1)));
    }
    function request(){if(!frame)frame=requestAnimationFrame(sync)}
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
    if(span<=1){setStep(index);return}
    window.scrollBy({top:section.getBoundingClientRect().top+span*index/(chapters.length-1)});
  }
  return <section id="how" ref={root} aria-label="How it works" data-scene={step}>
    <div className="story-frame">
      <div className="wrap">
        <div className="story-label micro"><span>01 / How it works</span><span>Fictional example</span></div>
        <div className="story-main">
          <div className="story-copy" aria-live="polite" aria-atomic="true"><div key={step}>
            <h2>{chapter.title}<br/><em>{chapter.accent}</em></h2>
            <p>{chapter.body}</p></div>
          </div>
          <Plot step={step}/>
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
