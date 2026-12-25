"use client";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {useEffect,useRef,type CSSProperties} from "react";
import {cityPoints,LAND,LEVELS,MAP,net} from "@/lib/morocco";
import {joinCities} from "@/lib/offer-map";
import "./night.css";

// UX-100. Scrolling lights the map. No number here: a visitor isn't signed in, and we don't invent counts.
const beats=[
  ["The problem","You have the skills.","Do you qualify?","A role asks for a degree. Another asks for two years of experience. Where does your work at 1337 count?"],
  ["Your evidence","Start with what","you built.","Compare the skills you used in a project with what employers across Morocco ask for. Keep the diploma question separate."],
  ["Your next step","Choose where","to spend your time.","See which skills show up across openings. Check the conditions on a promising role or practise one skill that opens more options."],
] as const;
const cities=["Casablanca","Rabat","Tanger","Fès","Marrakech","Agadir","Oujda"], left=new Set(["Casablanca","Rabat","Agadir","Marrakech","Oujda"]);
const layers=net(cities.map((name)=>[...cityPoints[name],name==="Casablanca"?74:52] as const)), all=layers.join("");
const links=joinCities(cities).map(([a,b])=>{const [ax,ay]=cityPoints[a],[bx,by]=cityPoints[b];return `M${ax} ${ay}Q${(ax+bx)/2+(by-ay)*.2} ${(ay+by)/2-(bx-ax)*.2} ${bx} ${by}`});
const example=[["Python",92],["SQL",74],["Docker",58]] as const;

export function Night(){
  const root=useRef<HTMLElement>(null),svg=useRef<SVGSVGElement>(null),lamp=useRef<SVGCircleElement>(null);
  useEffect(()=>{
    let frame=0,last=-1; // off screen the place never changes, so nothing is drawn again
    const sync=()=>{ frame=0; const section=root.current!,span=section.offsetHeight-section.firstElementChild!.clientHeight,p=span<=1?1:Math.max(0,Math.min(1,-section.getBoundingClientRect().top/span));
      if(p===last)return; last=p; section.style.setProperty("--p",p.toFixed(4)); section.dataset.beat=String(Math.min(beats.length-1,Math.floor(p*beats.length))); };
    const ask=()=>{ frame||=requestAnimationFrame(sync); };
    sync(); addEventListener("scroll",ask,{passive:true}); addEventListener("resize",ask);
    return ()=>{ cancelAnimationFrame(frame); removeEventListener("scroll",ask); removeEventListener("resize",ask); };
  },[]);
  const light=(e:React.PointerEvent)=>{ const world=svg.current?.querySelector<SVGGElement>(".night-world")?.getScreenCTM(); if(!world||!lamp.current)return; const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(world.inverse()); lamp.current.setAttribute("cx",String(at.x)); lamp.current.setAttribute("cy",String(at.y)); root.current!.dataset.lamp=""; };
  return <section id="market" ref={root} className="night" data-beat="0" aria-label="The offers of Morocco on one map" onPointerMove={light} onPointerLeave={()=>{ delete root.current!.dataset.lamp; }}>
    <div className="night-frame">
      <svg ref={svg} viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
        <defs><linearGradient id="night-ground" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38302b"/><stop offset="1" stopColor="#211f1d"/></linearGradient>
          <radialGradient id="night-halo"><stop offset="0" stopColor="#ffb48f" stopOpacity=".85"/><stop offset=".35" stopColor="#f15534" stopOpacity=".42"/><stop offset="1" stopColor="#f15534" stopOpacity="0"/></radialGradient>
          <radialGradient id="night-beam"><stop offset="0" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
          <mask id="night-lamp" maskUnits="userSpaceOnUse" x="0" y="0" width={MAP.width} height={MAP.height}><circle ref={lamp} cx={-200} cy={-200} r={70} fill="url(#night-beam)"/></mask></defs>
        <g className="night-world">
          <path d={LAND} fill="url(#night-ground)"/>
          {layers.map((d,i)=><path key={i} className="night-net" data-lit={i<LEVELS||undefined} style={{"--i":i} as CSSProperties} d={d}/>)}
          <path className="night-beam" d={all} mask="url(#night-lamp)"/>
          {links.map((d,i)=><path key={d} className="night-link" d={d} pathLength={100} style={{"--i":i} as CSSProperties}/>)}
          {cities.map((name,i)=><g key={name} className="night-city" transform={`translate(${cityPoints[name].join(" ")})`}><g style={{"--i":i} as CSSProperties}>
            <circle r={name==="Casablanca"?24:16} fill="url(#night-halo)"/><circle className="night-dot" r={name==="Casablanca"?5.5:3.8}/>
            <text x={left.has(name)?-10:10} y={4} textAnchor={left.has(name)?"end":"start"}>{name}</text></g></g>)}
        </g>
      </svg>
      <div className="wrap">
        <div className="micro section-id">02 / The market</div>
        <div className="night-beats">{beats.map(([label,title,accent,body],i)=><div key={label} className="night-beat" data-i={i}>
          <small className="micro">{label}</small><h2>{title}<br/><em>{accent}</em></h2><p>{body}</p>
          {i===2&&<><div className="night-sheet"><small className="micro">Job market, example</small>{example.map(([name,share])=><span key={name}>{name}<i style={{"--share":`${share}%`} as CSSProperties}/></span>)}</div>
            <Link className="pill start" href="/sign-in">Check my options <ArrowUpRight/></Link></>}
        </div>)}</div>
      </div>
    </div>
  </section>;
}
