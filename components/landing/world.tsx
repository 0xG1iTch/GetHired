// The story's one drawing: a campus, offices that stay silent, a bridge made of skills, and the company behind it. Everything stands on one isometric grid.
import type {Person} from "./people";

const U=40, C=U*.866, H=U/2;
export const WORLD={width:1700,height:1240};
export const ARRIVED=38.1; // the folder is handed over
export const LANE=2.6; // the folder travels along this line
/** Grid to drawing: x runs down the road, y comes towards you, z goes up. */
export const at=(x:number,y:number,z=0)=>[210+(x-y)*C,240+(x+y)*H-z*U] as const;
type P=readonly [number,number,number];
const shape=(...points:P[])=>`M${points.map((p)=>at(...p).map((n)=>n.toFixed(1)).join(" ")).join("L")}Z`;
const ink="#282828", paper="#f3f2ec", grey="#b3b3af", hot="#f15534", night="#3a3a37";

type Solid={x:number;y:number;z?:number;w:number;d:number;h:number;top?:string;front?:string;side?:string;line?:string};
const point=(x:number,y:number,z=0)=>at(x,y,z).map((n)=>n.toFixed(1)).join(" ");
/** The walls are plain rectangles inside a slanted group, so they can grow straight up from the ground. */
function Box({x,y,z=0,w,d,h,top=paper,front=paper,side=grey,line=ink,children}:Solid&{children?:React.ReactNode}){
  const X=x+w,Y=y+d;
  return <g stroke={line} strokeWidth="1.8" strokeLinejoin="round">
    <g transform={`matrix(.866 .5 0 1 ${point(x,Y,z)})`}><g className="wall"><rect y={-h*U} width={w*U} height={h*U} fill={front}/>{children}</g></g>
    <g transform={`matrix(.866 -.5 0 1 ${point(X,Y,z)})`}><rect className="wall" y={-h*U} width={d*U} height={h*U} fill={side}/></g>
    <path className="roof" style={{"--lift":`${h*U}px`} as React.CSSProperties} fill={top} d={shape([x,y,z+h],[X,y,z+h],[X,Y,z+h],[x,Y,z+h])}/>
  </g>;
}
/** The same volume as a plan: what stands there before it is built. */
function Plan({x,y,z=0,w,d,h}:Solid){
  const X=x+w,Y=y+d,Z=z+h;
  return <g className="plan"><path d={shape([x,y,z],[X,y,z],[X,Y,z],[x,Y,z])} strokeDasharray="none"/><path d={shape([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z])}/>{[[x,Y],[X,Y],[X,y]].map(([a,b])=><path key={`${a} ${b}`} d={`M${point(a,b,z)}L${point(a,b,Z)}`}/>)}</g>;
}
/** Windows on the wall that faces the road, in the wall's own flat space. */
function Windows({w,z,cols,rows,fill}:{w:number;z:number;cols:number;rows:number;fill:string}){
  const step=w*U/cols;
  return <g className="windows" fill={fill} strokeWidth="1.2">{Array.from({length:cols*rows},(_,i)=>
    <rect key={i} x={(i%cols+.2)*step} width={step*.6} height={U*.36} y={-(z+Math.floor(i/cols)*.62+.36)*U}/>)}</g>;
}
function Door({wall,w,h,fill}:{wall:number;w:number;h:number;fill:string}){
  return <rect className="door" x={(wall-w)/2*U} y={-h*U} width={w*U} height={h*U} fill={fill}/>;
}
/** Rises when the folder has walked far enough. The scroll sets data-up. */
function Built({from,children}:{from:number;children:React.ReactNode}){
  return <g className="built" data-from={from}>{children}</g>;
}
/** Text painted on the ground, along the road. */
function Ground({x,y,z=0,size,fill,children}:{x:number;y:number;z?:number;size:number;fill:string;children:string}){
  const [a,b]=at(x,y,z);
  return <text transform={`matrix(.866 .5 -.866 .5 ${a.toFixed(1)} ${b.toFixed(1)})`} fontSize={size} fontWeight="650" letterSpacing="-.02em" fill={fill}>{children}</text>;
}
function Pawn({x,y,on,wave}:{x:number;y:number;on?:boolean;wave?:boolean}){
  const [a,b]=at(x,y);
  return <g transform={`translate(${a.toFixed(1)} ${b.toFixed(1)})`}><ellipse rx="13" ry="7" fill="#141414" opacity=".55"/>
    <g className="pawn" data-on={on||undefined} stroke={ink} strokeWidth="1.8">
      {wave&&<path className="arm" d="M7-24 21-40" stroke={hot} strokeWidth="6" strokeLinecap="round"/>}
      <path d="M-10-2Q-11-29 0-30 11-29 10-2 0 5-10-2Z"/><circle cy="-38" r="8.5"/></g></g>;
}
function Palm({x,y}:{x:number;y:number}){
  const [a,b]=at(x,y);
  return <g transform={`translate(${a.toFixed(1)} ${b.toFixed(1)})`} fill="none" stroke={paper} strokeWidth="3" strokeLinecap="round"><path d="M0 0Q4-24 0-46"/><path d="M0-46Q-12-58-23-48M0-46Q12-60 24-49M0-46Q-9-66-17-66M0-46Q8-68 17-67M0-46V-68" strokeWidth="2.6"/></g>;
}
function Slab({x,w}:{x:number;w:number}){
  return <g><Box x={x} y={0} z={-.5} w={w} d={5} h={.5} top="#33332f" front="#1b1b1a" side="#141413" line="#76766f"/>
    <g stroke="#ffffff1c">{Array.from({length:Math.ceil(w)-1},(_,i)=><path key={i} d={shape([x+i+1,0,0],[x+i+1,5,0])}/>)}{[1,2,3,4].map((y)=><path key={y} d={shape([x,y,0],[x+w,y,0])}/>)}</g></g>;
}
const offices=[{x:7.6,w:1.9,h:3.1,cols:3,rows:4},{x:10.2,w:2,h:5.5,cols:3,rows:8},{x:12.9,w:1.7,h:2.5,cols:2,rows:3}];
/** Tops of the offices, for the name tags. */
export const tags=offices.map(({x,w,h},i)=>({name:["Cedar Tech","North Stack","Blue Harbor"][i],at:at(x+w/2,1,h+.25)}));
const plank=(i:number)=>({x:18.35+i*2.62,y:1.5,z:-.28,w:2.45,d:3.2,h:.28});
const size=(name:string)=>Math.min(22,150/name.length);

export function World({person,index}:{person:Person;index:number}){
  const gap=plank(3), school={x:.7,y:.4,w:4.9,d:1.4,h:1.5}, company={x:37.2,y:.3,w:3.4,d:1.8,h:3.7};
  const [from,to]=[gap.x+gap.w,18.35];
  return <svg className="world-drawing" viewBox={`0 0 ${WORLD.width} ${WORLD.height}`}>
    <Slab x={0} w={18}/>
    <Slab x={29} w={13}/>
    <Palm x={.4} y={2.2}/>
    <Plan {...school}/>
    <Built from={0}>
      <Box x={1} y={.5} w={.8} d={.8} h={3.3} front={night} side="#1f1f1e" line="#8b8b84"/>
      <Box {...school}><Windows w={school.w} z={.2} cols={9} rows={2} fill={ink}/></Box>
      <text transform={`matrix(.866 .5 0 1 ${point(school.x,school.y+school.d,0)})`} x={104} y={-66} fontSize="38" fontWeight="750" fill={hot}>1337</text>
    </Built>
    <Palm x={6.4} y={1.6}/>
    {[[1.1,4.3],[2.3,4.55],[4.5,4.5],[5.6,4.2]].map(([x,y],i)=><Pawn key={i} x={x} y={y} on={i===index}/>)}
    {offices.map(({x,w,h,cols,rows})=>{const office={x,y:.3,w,d:1.5,h}; return <g key={x}><Plan {...office}/>
      <Built from={x-2.6}><Box {...office} top="#55554f" front={night} side="#1f1f1e" line="#8b8b84"><Windows w={w} z={.75} cols={cols} rows={rows-1} fill="#20201f"/><Door wall={w} w={.56} h={.6} fill="#20201f"/></Box></Built></g>;})}
    <g className="letters">{offices.map(({x,w})=>{const [a,b]=at(x+w/2+.5,2.2); return <g key={x} transform={`translate(${a.toFixed(1)} ${b.toFixed(1)})`}><g className="letter" data-from={x-1.6}><path d="M-19-14H19V12H-19Z" fill={paper} stroke={ink} strokeWidth="1.8"/><path d="M-19-14 0 2 19-14" fill="none" stroke={ink} strokeWidth="1.8"/></g></g>;})}</g>
    <g className="measure" data-from={16.6}><path d={`M${point(to,5.3)}L${point(from,5.3)}M${point(to,5.1)}L${point(to,5.5)}M${point(from,5.1)}L${point(from,5.5)}`}/><Ground x={20.9} y={6} size={17} fill="#d5d4cf">What the offer asks for</Ground></g>
    {person.have.map(([skill],i)=>{const p=plank(i); return <g key={i}><Plan {...p}/><Built from={p.x-1}><g className="lands"><Box {...p}/><Ground x={p.x+.25} y={p.y+2.85} size={size(skill)} fill={ink}>{skill}</Ground></g></Built></g>;})}
    <path d={shape([gap.x,gap.y,0],[gap.x+gap.w,gap.y,0],[gap.x+gap.w,gap.y+gap.d,0],[gap.x,gap.y+gap.d,0])} className="gap" fill="#f1553412" stroke={hot} strokeWidth="2.4" strokeDasharray="8 7"/>
    <Ground x={gap.x+.25} y={gap.y+2.85} size={size(person.miss)} fill="#ff8165">{person.miss}</Ground>
    <Built from={25.5}><g className="lands"><Box {...gap} top={hot} front="#c43f22" side="#9e3019"/><Ground x={gap.x+.25} y={gap.y+2.85} size={size(person.miss)} fill={ink}>{person.miss}</Ground></g></Built>
    <path className="road" d={`M${point(2.2,LANE)}L${point(38.7,LANE)}`} pathLength="1" fill="none" stroke={hot} strokeWidth="3.4"/>
    <Pawn x={33.2} y={1.7} on wave/>
    <Palm x={36} y={1}/>
    <Plan {...company}/>
    <g className="company" data-from={ARRIVED}><Built from={29.4}><Box {...company}><Windows w={company.w} z={1.5} cols={5} rows={3} fill={ink}/><text x={9} y={-131} fontSize="17" fontWeight="750" stroke="none" fill={ink}>ATLAS LABS</text><Door wall={company.w} w={.8} h={1.2} fill={hot}/></Box></Built></g>
  </svg>;
}
