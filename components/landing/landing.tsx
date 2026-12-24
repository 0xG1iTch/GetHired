"use client";
import Link from "next/link";
import {ThemeToggle} from "@/components/shell/theme-toggle";
import {useRef,useState} from "react";
import {ArrowUpRight,ArrowRight,ArrowDown,Play,X,Menu,Plus,Asterisk,Check,BriefcaseBusiness,CornerDownRight} from "lucide-react";
import {Briefcase} from "./briefcase";
import {Brand} from "./brand";
import {Drawing, InkName} from "./drawing";
import {Intro} from "./intro";

import {people,type Person} from "./people";
import {SearchStory} from "./search-story";
import "./story.css";

const questions=[
  ["Who is GetHired for?","1337 students and alumni: a first internship, a first job, or a better one. The offers are in Morocco, or remote from Morocco."],
  ["Do I need a 42 account?","No. You can start with GitHub alone. Linking 42 adds your validated cursus projects, and you can add personal projects by hand."],
  ["How do you calculate fit?","From your chosen path, the skills you confirmed, your projects and your preferences. It tells you how much of the offer you cover, not your chance of getting hired."],
  ["What happens to my CV?","Your browser reads the file, so we never receive the file itself. We save its text for you alone, and you can delete it."],
  ["Can the agent apply for me?","No. It explains offers, compares them and helps you practise. You choose where to apply, and you send every application yourself."],
  ["Who can see my experience?","Only you, until you decide. You can be counted without your name, or share a story after a review. You can take back either choice."],
];
const parts=[
  ["Live offers","Internships and jobs from employers' own sites, checked several times a day."],
  ["Career roadmap","What to learn next, with projects that show it and coding tests to practise."],
  ["My CV","Checked section by section, then adapted to a role, an offer or a company."],
  ["Companies and stories","Who hires, what they ask, and what 1337 people lived there."],
  ["Events","Hackathons, contests and meetups that fit your path."],
  ["Your applications","Every offer you follow, with the next thing to do."],
];
const promptsFor=(p:Person)=>[
  ["Why does this offer fit me?",`You can prove ${p.have.map(([skill])=>skill).join(", ")}. ${p.miss} is the one skill left to show.`],
  ["What do I learn first?",`${p.miss}. ${p.build}`],
  ["Practise an interview",p.question],
];
function Example({person,preview=false}:{person:Person;preview?:boolean}){
  const [selected,setSelected]=useState(0), prompts=promptsFor(person);
  return <div className="example">
    <div className="example-head"><span className="micro">Example, fictional offer</span>
      {preview&&<button className="end-tour" aria-label="Close demo" onClick={e=>e.currentTarget.closest("dialog")?.close()}><X size={20}/></button>}
    </div>
    <div className="example-main">
      <section className="demo-role">
        <div className="role-title"><Briefcase/><div><h3>{person.title}</h3><p>Atlas Labs, Casablanca</p></div></div>
        <p>{person.plain}.</p>
        <div className="skill-summary micro">3 of 4 skills match</div>
        <ul>{person.have.map(([skill,proof])=><li key={skill}>{skill}<span><Check size={16}/>{proof}</span></li>)}<li>{person.miss}<span><CornerDownRight size={16}/>To learn next</span></li></ul>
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
  const [id,choose]=useState(people[0].id), person=people.find((p)=>p.id===id)!;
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
          <div className="kicker micro"><BriefcaseBusiness size={16} color="var(--hot)"/> Internships and jobs for 1337</div>
          <h1>Stop<br/>applying<br/><span className="hero-word">blind.</span></h1>
          <p>See what an offer really asks, what you already have, and how someone from 1337 got in. Then apply with proof.</p>
          <div className="actions"><Link className="pill start" href="/sign-in">Check where I stand <ArrowUpRight/></Link>
          <button className="watch" aria-haspopup="dialog" onClick={()=>{setPreview(true);dialog.current?.showModal()}}><span><Play size={13} fill="currentColor"/></span> Try the demo</button></div>
        </div>
        <Drawing/>
        <div className="hero-foot micro"><a href="#how"><ArrowDown size={16}/> Find your story</a><span>Fig. 01 <i/> From campus to career</span></div>
      </section>
      <SearchStory who={person} choose={choose}/>
      <section id="agent" className="block-section"><div className="wrap">
        <div className="micro section-id">02 / Career agent</div><h2>Not sure?<br/>Ask it<span>.</span></h2>
        <p className="demo-note">The agent knows the offer and the skills you confirmed. Try a question.</p><Example person={person}/>
      </div></section>
      <section id="inside" className="block-section"><div className="wrap">
        <div className="micro section-id">03 / What&apos;s inside</div><h2>All in one place</h2>
        <dl className="parts">{parts.map(([title,text])=><div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <p className="promise"><strong>Private until you say so.</strong> Your CV, goals and applications are yours. You can download or delete them at any time.</p>
      </div></section>
      <section id="faq" className="block-section"><div className="wrap faq-flex">
        <div><div className="micro section-id">04 / FAQ</div><h2>Common questions</h2></div>
        <div>{questions.map(([title,answer])=><details key={title}><summary>{title}<Plus size={20}/></summary><p>{answer}</p></details>)}</div>
      </div></section>
    </main>
    <footer><div className="wrap"><Brand/><Link className="pill start" href="/sign-in">Check where I stand <ArrowRight/></Link></div><InkName/></footer>
    <dialog ref={dialog} className="tour" aria-label="Example job match and career agent" onClose={()=>setPreview(false)} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
      {preview&&<Example person={person} preview/>}
    </dialog>
  </div>;
}
