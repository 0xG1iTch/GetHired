"use client";
import Link from "next/link";
import {ThemeToggle} from "@/components/shell/theme-toggle";
import {useRef,useState} from "react";
import {ArrowUpRight,ArrowRight,ArrowDown,Play,X,Menu,Plus,Asterisk,Check,BriefcaseBusiness,CornerDownRight} from "lucide-react";
import {Briefcase} from "./briefcase";
import {Brand} from "./brand";
import {Drawing, InkName} from "./drawing";
import {Intro} from "./intro";

import {SearchStory} from "./search-story";
import "./story.css";

const questions=[
  ["Who is GetHired for?","GetHired is built for 1337 students and alumni looking for internships and jobs in Morocco or through the 42 network."],
  ["Do I need a 42 account?","You can start with GitHub alone. Linking 42 imports validated cursus projects. You can also add personal projects by hand."],
  ["How do you calculate fit?","Your chosen path, confirmed skills, project evidence and preferences determine the score. Shared hiring history can help order closely matched roles. Fit measures alignment with the listing, not your chance of getting hired."],
  ["Can the agent apply for me?","No. Your agent can explain requirements, compare roles and help you practise. You choose where to apply and submit each application yourself."],
  ["Who can see my experience?","Your experiences are private by default. You can opt into anonymous counts or submit a separate story for review. You can withdraw either choice."],
];
const prompts=[
 ["Why does this role fit?","You’ve fixed bugs and written tests. Atlas Labs needs both. A 1337 student worked there before, but check whether your training qualifies for this opening."],
 ["How do I ask about eligibility?","Try this message. “Hi, I’ve finished the 1337 program and have experience debugging and testing software. Do you consider applicants without a bachelor’s degree for this role?”"],
 ["Practise an interview","Tell me about a bug you fixed with a teammate. How did you find the cause, and how did you check that the fix worked?"],
];
function Example({preview=false}:{preview?:boolean}){
  const [selected,setSelected]=useState(0);
  return <div className="example">
    <div className="example-head"><span className="micro">Job preview · Fictional role</span>
      {preview&&<button className="end-tour" aria-label="Close demo" onClick={e=>e.currentTarget.closest("dialog")?.close()}><X size={20}/></button>}
    </div>
    <div className="example-main">
      <section className="demo-role">
        <div className="role-title"><Briefcase/><div><h3>Junior Developer</h3><p>Atlas Labs · Casablanca</p></div></div>
        <p>Work with the product team to fix bugs, write automated tests and review code changes.</p>
        <div className="skill-summary micro">2 of 3 skills match</div>
        <ul>{["Debugging","Testing","Code review"].map((skill,i)=><li key={skill}>{skill}<span>{i<2?<Check size={16}/>:<CornerDownRight size={16}/>}{i<2?"Confirmed":"To practise"}</span></li>)}</ul>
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
      <div className="entry"><ThemeToggle/><Link href="/sign-in">Sign in</Link><Link href="/sign-in" className="pill ink">Get started <ArrowUpRight/></Link>
      <button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>
    </div></header>
    <main>
      <section className="hero wrap">
        <div className="pitch">
          <div className="kicker micro"><BriefcaseBusiness size={16} color="var(--hot)"/> Jobs & internships for 1337</div>
          <h1>Finished<br/><span className="hero-word">1337?</span><br/>Now what?</h1>
          <p>Find your first job or internship. GetHired compares each listing with your skills and shows where 1337 students have worked before.</p>
          <div className="actions"><Link className="pill start" href="/sign-in">Build my profile <ArrowUpRight/></Link>
          <button className="watch" aria-haspopup="dialog" onClick={()=>{setPreview(true);dialog.current?.showModal()}}><span><Play size={13} fill="currentColor"/></span> Try the demo</button></div>
        </div>
        <Drawing/>
        <div className="hero-foot micro"><a href="#how"><ArrowDown size={16}/> Follow the search</a><span>Fig. 01 <i/> From campus to career</span></div>
      </section>
      <SearchStory/>
      <section id="agent" className="block-section"><div className="wrap">
        <div className="micro section-id">02 / Career agent</div><h2>Ask about<br/>Atlas Labs<span>.</span></h2>
        <p className="demo-note">Explore the role, check eligibility or practise your answer.</p><Example/>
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
