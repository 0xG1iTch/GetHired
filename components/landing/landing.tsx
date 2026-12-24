"use client";
import Link from "next/link";
import {ThemeToggle} from "@/components/shell/theme-toggle";
import {useRef,useState} from "react";
import {ArrowUpRight,ArrowRight,ArrowDown,AppWindow,X,Menu,Plus,Asterisk,Check,BriefcaseBusiness,CornerDownRight} from "lucide-react";
import {Briefcase} from "./briefcase";
import {Brand} from "./brand";
import {Drawing, InkName} from "./drawing";
import {Intro} from "./intro";

import {people,type Person} from "./people";
import {SearchStory} from "./search-story";
import {Night} from "./night";
import {Tour} from "./tour";
import "./story.css";

const questions=[
  ["Who is GetHired for?","1337 students and alumni: a first internship, a first job, or a better one. Explore roles in Morocco and, with a linked 42 account, worldwide offers in a separate Intra view."],
  ["Do I need a 42 account?","No. You can start with GitHub alone. Linking 42 adds your validated cursus projects, and you can add personal projects by hand."],
  ["How do you calculate fit?","From your chosen path, the skills you confirmed, your projects and your preferences. It tells you how much of the offer you cover, not your chance of getting hired."],
  ["What happens to my CV?","Your browser reads the file, so we never receive the file itself. We save its text for you alone, and you can delete it."],
  ["Can the agent apply for me?","No. It explains offers, compares them and helps you practise. You choose where to apply, and you send every application yourself."],
  ["Who can see my experience?","Only you, until you decide. You can be counted without your name, or share a story after a review. You can take back either choice."],
];
const parts=[
  ["Where do I fit?","Compare career paths using the skills you confirmed. See what the work involves before choosing a direction."],
  ["What can I show?","Turn your part of a project into an example you can explain in an interview."],
  ["Is it worth applying?","Check degree requirements alongside what other 1337 students have shared. Ask the employer when the wording is unclear."],
  ["What should I learn?","Pick a skill that comes up in roles you want. Practise it and come back with a project that shows it."],
];
const promptsFor=(p:Person)=>[
  ["Why does this offer fit me?",`You can prove ${p.have.map(([skill])=>skill).join(", ")}. ${p.miss} is the one skill left to show.`],
  ["What do I learn first?",`${p.miss}. ${p.build}`],
  ["What if they ask for a degree?","Check the exact wording. Ask whether your 1337 projects can count as equivalent training before investing time in the application."],
  ["Practise an interview",p.question],
];
function Example({person}:{person:Person}){
  const [selected,setSelected]=useState(0), prompts=promptsFor(person);
  return <div className="example">
    <div className="example-head"><span className="micro">Example, fictional offer</span></div>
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
          <p>Finishing 1337 with projects and no job title? See which roles fit your work, which degree requirements to check and what to learn next.</p>
          <div className="actions"><Link className="pill start" href="/sign-in">Check where I stand <ArrowUpRight/></Link>
          <button className="watch" aria-haspopup="dialog" onClick={()=>{setPreview(true);dialog.current?.showModal()}}><span><AppWindow size={15}/></span> See the real app</button></div>
        </div>
        <Drawing/>
        <div className="hero-foot micro"><a href="#how"><ArrowDown size={16}/> Find your story</a><span>Fig. 01 <i/> From campus to career</span></div>
      </section>
      <SearchStory who={person} choose={choose}/>
      <Night/>
      <section id="agent" className="block-section"><div className="wrap">
        <div className="micro section-id">03 / Career agent</div><h2>Know why<br/>you fit<span>.</span></h2>
        <p className="demo-note">Your career agent connects each requirement to your work. Try a question about this example.</p><Example person={person}/>
      </div></section>
      <section id="inside" className="block-section"><div className="wrap">
        <div className="micro section-id">04 / What&apos;s inside</div><h2>Four questions that matter</h2>
        <dl className="parts">{parts.map(([title,text])=><div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        <p className="promise"><strong>Private until you say so.</strong> Your CV, goals and applications are yours. You can download or delete them at any time.</p>
      </div></section>
      <section id="faq" className="block-section"><div className="wrap faq-flex">
        <div><div className="micro section-id">05 / FAQ</div><h2>Common questions</h2></div>
        <div>{questions.map(([title,answer])=><details key={title}><summary>{title}<Plus size={20}/></summary><p>{answer}</p></details>)}</div>
      </div></section>
    </main>
    <footer><div className="wrap"><Brand/><Link className="pill start" href="/sign-in">Check where I stand <ArrowRight/></Link></div><InkName/></footer>
    <dialog ref={dialog} className="tour" aria-label="How you use GetHired" onClose={()=>setPreview(false)} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
      {preview&&<Tour/>}
    </dialog>
  </div>;
}
