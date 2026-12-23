"use client";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {Menu,X,LogOut,Terminal,Search,ArrowUpRight,Moon,Sun} from "lucide-react";
import {Sheet,SheetContent,SheetDescription,SheetHeader,SheetTitle,SheetTrigger} from "@/components/ui/sheet";
import {Navigation,sections} from "./nav";
import {Trail} from "./trail";
import {Brand} from "@/components/landing/brand";

const beside="(min-width: 1150px)";
export function AppShell({children,chat,reviewer,waiting}:{children:React.ReactNode;chat:React.ReactNode;reviewer:boolean;waiting:number}){
  const workspace = usePathname() === "/agent";
  const dialog=useRef<HTMLDialogElement>(null), search=useRef<HTMLDialogElement>(null);
  const [chatOpen,setChatOpen]=useState(false),[query,setQuery]=useState(""),[dark,setDark]=useState(false);
  function openChat(){
    const d=dialog.current!;
    if(window.matchMedia(beside).matches)d.show();else d.showModal();
    setChatOpen(true);
  }
  useEffect(()=>{
    const media=window.matchMedia(beside);
    function resize(){if(dialog.current?.open){dialog.current.close();openChat()}}
    function key(e:KeyboardEvent){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();search.current?.showModal()}
    }
    function ask(){if(dialog.current&&!dialog.current.open)openChat()} // sent by <AskAgent>
    const frame=requestAnimationFrame(()=>{
      setDark(localStorage.getItem("gh-theme")==="dark");
      if(!workspace&&media.matches&&!dialog.current?.open){openChat(); document.querySelector<HTMLElement>("#content")?.focus({preventScroll:true})}
    });
    window.addEventListener("keydown",key);window.addEventListener("open-agent",ask);media.addEventListener("change",resize);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("keydown",key);window.removeEventListener("open-agent",ask);media.removeEventListener("change",resize)};
  },[workspace]);
  const filtered=sections.filter(([url,label])=> (reviewer||url!=="/review")&&label.toLowerCase().includes(query.trim().toLowerCase()));
  const logout=<form action="/auth/sign-out" method="post"><button className="flex items-center gap-3 p-3 text-sm"><LogOut size={16}/>Sign out</button></form>;
  return <div className="desk" data-theme={dark?"night":"day"}>
    <Trail/>
    <a href="#content" className="sr-only focus:not-sr-only">Skip to content</a>
    <aside className="rail">
      <Link href="/agent"><Brand/></Link>
      <Navigation reviewer={reviewer} waiting={waiting}/>
      <div className="mt-auto pt-10">{logout}</div>
    </aside>
    <div className="bench">
      <header className="toolbar">
        <Sheet><SheetTrigger className="drawer-button" aria-label="Open navigation"><Menu size={21}/></SheetTrigger>
          <SheetContent side="left"><SheetHeader><SheetTitle>GetHired</SheetTitle><SheetDescription className="sr-only">Workspace navigation</SheetDescription></SheetHeader>
            <div className="overflow-y-auto px-4"><Navigation reviewer={reviewer} waiting={waiting} mobile/>{logout}</div>
          </SheetContent>
        </Sheet>
        <button className="jump" onClick={()=>search.current?.showModal()} aria-label="Search pages"><Search size={16}/><span>Find a page</span><kbd>⌘ K</kbd></button>
        <button className="ml-auto p-2" aria-label="Toggle dark mode" onClick={()=>{localStorage.setItem("gh-theme",dark?"day":"dark");setDark(!dark)}}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        {workspace ? <a className="open-agent" href="#content" onClick={e => {
          const target=document.getElementById("assistant-input") ?? document.getElementById("mission-setup");
          if(target){ e.preventDefault(); target.focus(); target.scrollIntoView({block:"center"}); }
        }}><Terminal size={17}/>Career agent</a> :
        <button className="open-agent" onClick={()=>chatOpen?dialog.current?.close():openChat()} aria-expanded={chatOpen} aria-controls="assistant"><Terminal size={17}/>Career agent</button>}
      </header>
      <div className="flex flex-1">
        <main id="content" tabIndex={-1} className="work-area">{children}</main>
        {!workspace && <dialog id="assistant" aria-labelledby="assistant-title" ref={dialog} onClose={()=>setChatOpen(dialog.current?.open??false)}>
          <header><h2 id="assistant-title"><Terminal size={18}/>Career agent</h2><button onClick={()=>dialog.current?.close()} aria-label="Close agent"><X size={18}/></button></header>
          <div data-chat-scroll className="flex-1 overflow-y-auto p-5">{chat}</div>
        </dialog>}
      </div>
    </div>
    <dialog className="finder" ref={search} aria-label="Jump to page" onClose={()=>setQuery("")}>
      <header><Search size={18}/><input autoFocus placeholder="Find a page" aria-label="Find a page" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") search.current?.querySelector("a")?.click()}}/><button aria-label="Close search" onClick={()=>search.current?.close()}><X size={17}/></button></header>
      {filtered.map(([href,label,Icon])=><Link key={href} href={href} onClick={()=>search.current?.close()}><Icon size={16}/>{label}<ArrowUpRight className="ml-auto" size={14}/></Link>)}
      {!filtered.length&&<p className="p-5">No page found. Try “skills” or “applications”.</p>}
    </dialog>
  </div>;
}
