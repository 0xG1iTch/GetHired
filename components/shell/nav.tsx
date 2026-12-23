"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Terminal,BriefcaseBusiness,Building2,Milestone,PanelsTopLeft,Route,FolderGit2,BookOpen,Plug,ShieldCheck} from "lucide-react";
import { SheetClose } from "@/components/ui/sheet";

export const sections=[
  ["/agent","Career agent",Terminal],
  ["/opportunities","Job matches",BriefcaseBusiness],
  ["/companies","Companies",Building2],
  ["/applications","Applications",PanelsTopLeft],
  ["/plan","Action plan",Route],
  ["/paths","Career paths",Milestone],
  ["/profile","Projects & skills",FolderGit2],
  ["/experiences","My experiences",BookOpen],
  ["/connections","Connected accounts",Plug],
  ["/review","Review",ShieldCheck],
] as const;
export function Navigation({mobile,reviewer}:{mobile?:boolean;reviewer:boolean}){
  const path=usePathname();
  return <nav aria-label="Sections" className="rail-nav">{sections.map(([url,label,Icon],index)=>{
    if(url==="/review"&&!reviewer)return null;
    const link=<Link href={url} aria-current={path===url||path.startsWith(url+"/")?"page":undefined}><Icon size={17}/>{label}</Link>;
    return <div key={url}>{(index===0||url==="/profile")&&<div className="micro">{index?"My profile":"Job search"}</div>}
      {mobile?<SheetClose asChild>{link}</SheetClose>:link}</div>;
  })}</nav>;
}
