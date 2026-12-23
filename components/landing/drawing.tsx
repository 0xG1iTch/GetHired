"use client";

import {useRef, useState, type PointerEvent} from "react";
import {Campus} from "./campus";

const points = [
  {x:268,y:123,name:"Projects",note:"webserv · You built an HTTP server."},
  {x:488,y:280,name:"Skills",note:"HTTP · You confirmed writing the request parser."},
  {x:199,y:287,name:"Job matches",note:"Backend Intern · Show how you handled malformed requests."},
];

export function Drawing(){
  const [selected,select] = useState<number|null>(null);
  const start = useRef<{x:number;y:number}|null>(null);
  const box = useRef<SVGRectElement>(null);
  const ruler = useRef<SVGGElement>(null);
  const label = useRef<SVGTextElement>(null);

  function locate(e:PointerEvent<SVGSVGElement>){
    const inverse = e.currentTarget.getScreenCTM()?.inverse();
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse);
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const {x,y}=locate(e);
    ruler.current?.setAttribute("transform",`translate(${x} ${y})`);
    if(label.current){
      label.current.textContent=`X ${Math.round(x)}  Y ${Math.round(y)}`;
      label.current.setAttribute("x",x>490?"-115":"12");
      label.current.setAttribute("y",y<40?"24":"-12");
    }
    if(!start.current || !box.current) return;
    const a=start.current;
    const rect={x:Math.min(x,a.x),y:Math.min(y,a.y),width:Math.abs(x-a.x),height:Math.abs(y-a.y)};
    for(const [key,value] of Object.entries(rect)) box.current.setAttribute(key,String(value));
  }
  function clear(){
    start.current=null;
    box.current?.setAttribute("width","0");
  }
  function end(e:PointerEvent<SVGSVGElement>){
    if(!start.current)return;
    const {x,y}=locate(e);
    const a=start.current;
    const hit=points.findIndex(p=>p.x>=Math.min(x,a.x)-12 && p.x<=Math.max(x,a.x)+12 &&
      p.y>=Math.min(y,a.y)-12 && p.y<=Math.max(y,a.y)+12);
    select(hit<0?null:hit);
    clear();
  }
  return <div className="stage" onKeyDown={e=>{if(e.key==="Escape")select(null)}}>
    <Campus/>
    <svg className="plot" viewBox="0 0 620 510" aria-hidden="true"
      onPointerDown={e=>{
        if(!e.isPrimary || e.button!==0)return;
        start.current=locate(e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }} onPointerMove={move} onPointerUp={end} onPointerCancel={clear} onLostPointerCapture={clear}>
      <g ref={ruler} className="ruler" transform="translate(-800 -800)">
        <path d="M-620 0H620 M0 -510V510" stroke="currentColor" opacity=".42" strokeDasharray="3 3"/>
        <path d="M-8 0H8M0 -8V8" stroke="var(--hot)" strokeWidth="2"/>
        <text ref={label} fill="currentColor" fontSize="12" fontFamily="monospace" stroke="var(--paper)" strokeWidth="4" paintOrder="stroke"/>
      </g>
      <rect ref={box} stroke="var(--hot)" fill="var(--hot)" fillOpacity=".12"/>
    </svg>
    <div className="pins">
      {points.map(({x,y,name},i)=><button key={name} type="button" aria-label={name+" example"}
        aria-pressed={selected===i} style={{left:x/6.2+"%",top:y/5.1+"%"}}
        onClick={()=>select(selected===i?null:i)}/>)}
    </div>
    <div className="plot-note micro" aria-live="polite">
      {selected===null?<><span>Drag over</span><b>Tap</b> a marker to explore</>:
        <button onClick={()=>select(null)}>Example / {points[selected].note} ×</button>}
    </div>
  </div>;
}

export function InkName(){
  return <div className="wrap ink-name" aria-hidden="true" onPointerMove={e=>{
    const el=e.currentTarget, rect=el.getBoundingClientRect();
    el.style.setProperty("--x",e.clientX-rect.left+"px");
    el.style.setProperty("--y",e.clientY-rect.top+"px");
  }}>
    <svg viewBox="0 0 1000 157">
      <defs>
        <text id="signature" x="1" y="143" textLength="998" lengthAdjust="spacingAndGlyphs">GETHIRED</text>
      </defs>
      <use href="#signature" fill="none" stroke="currentColor"/>
      <g><use href="#signature" fill="currentColor"/></g>
    </svg>
  </div>;
}
