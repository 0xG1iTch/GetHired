"use client";
import Link from "next/link";
import {useRef,useState} from "react";
import {ArrowUpRight,ArrowRight,ArrowDown,Play,X,Menu,Plus,Asterisk,Check,BriefcaseBusiness,CornerDownRight} from "lucide-react";
import {Briefcase} from "./briefcase";
import {Brand} from "./brand";
import {Drawing, InkName} from "./drawing";
import {Intro} from "./intro";

const steps=[
  ["Import your projects","Sign in with GitHub and choose which public repositories to add. Connect 42 for completed cursus projects, or add your own."],
  ["Confirm your skills","Tell us what you built. You decide which skills count toward your matches."],
  ["Explore your matches","Compare roles, spot missing skills and build a practice plan with your career agent."],
];
const questions=[
  ["Who is GetHired for?","GetHired is built for 1337 students and alumni looking for internships and jobs in Morocco or through the 42 network."],
  ["Do I need a 42 account?","You can start with GitHub alone. Linking 42 imports validated cursus projects. You can also add personal projects by hand."],
  ["How do you calculate fit?","Your chosen path, confirmed skills, project evidence and preferences determine the score. Shared hiring history can help order closely matched roles. Fit measures alignment with the listing, not your chance of getting hired."],
  ["Can the agent apply for me?","No. Your agent can explain requirements, compare roles and help you practise. You choose where to apply and submit each application yourself."],
  ["Who can see my experience?","Your experiences are private by default. You can opt into anonymous counts or submit a separate story for review. You can withdraw either choice."],
];
const prompts=[
 ["Why does this role fit?","You’ve confirmed HTTP and Docker, two skills this team needs for its API. The third is SQL. Try a small database exercise before you apply."],
 ["What should I learn next?","Start with SQL. Create two tables for users and requests, then write a query that returns the busiest users. Test it with an empty table."],
 ["Practise an interview","Walk me through how a server handles an HTTP request. How would you handle a client that disconnects halfway through a request?"],
];
function StepDiagram({index}:{index:number}){
  const lines = [
    ["M8 22 42 5l34 17-34 17z","M8 31l34 17 34-17M8 40l34 17 34-17","M42 39v18"],
    ["M12 14 42 2l30 12v30L42 58 12 44z","M12 14l30 14 30-14M42 28v30","M25 30l8 8 23-22"],
    ["M11 19h61v34H11zM30 19V9h23v10","M11 29l30 9 31-9","M36 34h10v8H36z"]
  ];
  return <svg viewBox="0 0 84 62" aria-hidden="true" className="step-diagram">
    {lines[index].map(d=><path key={d} d={d} pathLength="1"/>)}
  </svg>;
}
function Example({preview=false}:{preview?:boolean}){
  const [selected,setSelected]=useState(0);
  return <div className="example">
    <div className="example-head"><span className="micro">Job preview · Fictional role</span>
      {preview&&<button className="end-tour" aria-label="Close demo" onClick={e=>e.currentTarget.closest("dialog")?.close()}><X size={20}/></button>}
    </div>
    <div className="example-main">
      <section className="demo-role">
        <div className="role-title"><Briefcase/><div><h3>Backend Intern</h3><p>Atlas Labs · Casablanca</p></div></div>
        <p>Build API endpoints, run services in Docker and write SQL queries for a reporting tool.</p>
        <div className="skill-summary micro">2 of 3 skills match</div>
        <ul>{["HTTP","Docker","SQL"].map((skill,i)=><li key={skill}>{skill}<span>{i<2?<Check size={16}/>:<CornerDownRight size={16}/>}{i<2?"Confirmed":"To practise"}</span></li>)}</ul>
      </section>
      <section><strong className="flex items-center gap-2"><Asterisk color="var(--hot)"/>Career agent</strong>
        <div className="response" aria-live="polite" aria-atomic="true"><b key={selected}>{prompts[selected][0]}</b><p>{prompts[selected][1]}</p></div>
        <div className="prompt-list">{prompts.map(([q],i)=><button key={q} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{q}<ArrowUpRight size={14}/></button>)}</div>
      </section>
    </div>
  </div>;
}
export function Landing(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [preview,setPreview]=useState(false);
  const [menu,setMenu]=useState(false);
  return <div className="landing">
    <Intro/>
    <header className="mast"><div className="wrap">
      <Link href="/" aria-label="GetHired home"><Brand/></Link>
      <nav aria-label="Main" id="public-links" className={menu?"links shown":"links"} onClick={()=>setMenu(false)}><a href="#how">How it works</a><a href="#agent">Career agent</a><a href="#faq">FAQ</a></nav>
      <div className="entry"><Link href="/sign-in">Sign in</Link><Link href="/sign-in" className="pill ink">Get started <ArrowUpRight/></Link>
      <button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>
    </div></header>
    <main>
      <section className="hero wrap">
        <div className="pitch">
          <div className="kicker micro"><BriefcaseBusiness size={16} color="var(--hot)"/> Jobs & internships for 1337</div>
          <h1>Find <span>jobs</span><br/>that fit<br/>your skills<span>.</span></h1>
          <p>GetHired uses your GitHub and 42 projects to find jobs and internships. Ask your career agent why a role fits and what to practise next.</p>
          <div className="actions"><Link className="pill start" href="/sign-in">Build my profile <ArrowUpRight/></Link>
          <button className="watch" aria-haspopup="dialog" onClick={()=>{setPreview(true);dialog.current?.showModal()}}><span><Play size={13} fill="currentColor"/></span> Try the demo</button></div>
        </div>
        <Drawing/>
        <div className="hero-foot micro"><a href="#how"><ArrowDown size={16}/> How it works</a><span>Fig. 01 <i/> From campus to career</span></div>
      </section>
      <section id="how" className="block-section">
        <div className="wrap"><div className="micro section-id">01 / How it works</div>
        <h2>From projects<br/>to job matches<span>.</span></h2>
        <div className="steps">{steps.map(([title,copy],i)=><article key={title}><span className="micro">0{i+1}</span><StepDiagram index={i}/><h3>{title}</h3><p>{copy}</p></article>)}</div></div>
      </section>
      <section id="agent" className="block-section"><div className="wrap">
        <div className="micro section-id">02 / Career agent</div><h2>What makes a<br/>good match?</h2>
        <p className="demo-note">Choose a question to see how the agent uses a student’s projects to explain a match.</p><Example/>
      </div></section>
      <section id="faq" className="block-section"><div className="wrap faq-flex">
        <div><div className="micro section-id">03 / FAQ</div><h2>Common questions</h2></div>
        <div>{questions.map(([title,answer])=><details key={title}><summary>{title}<Plus size={20}/></summary><p>{answer}</p></details>)}</div>
      </div></section>
    </main>
    <footer><div className="wrap"><Brand/><Link className="pill start" href="/sign-in">Build my profile <ArrowRight/></Link></div><InkName/></footer>
    <dialog ref={dialog} className="tour" aria-label="Example job match and career agent" onClose={()=>setPreview(false)} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
      {preview&&<Example preview/>}
    </dialog>
  </div>;
}
