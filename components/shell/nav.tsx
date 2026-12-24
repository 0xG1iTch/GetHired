"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Terminal,BriefcaseBusiness,Building2,Milestone,PanelsTopLeft,Route,FolderGit2,BookOpen,Settings,ShieldCheck,MessagesSquare,CircleUser,CalendarDays} from "lucide-react";
import { SheetClose } from "@/components/ui/sheet";

export const sections=[
  ["/agent","Career agent",Terminal],
  ["/opportunities","Live offers",BriefcaseBusiness],
  ["/companies","Companies",Building2],
  ["/events","Events",CalendarDays],
  ["/stories","Student stories",MessagesSquare],
  ["/applications","Applications",PanelsTopLeft],
  ["/plan","Action plan",Route],
  ["/me","My profile",CircleUser],
  ["/paths","Career paths",Milestone],
  ["/profile","Projects & skills",FolderGit2],
  ["/experiences","My experiences",BookOpen],
  ["/review","Review",ShieldCheck],
  ["/settings","Settings",Settings],
] as const;
const groups:Record<string,string>={"/agent":"Job search","/me":"Me","/review":"Reviewer"};
export function Navigation({mobile,reviewer,waiting}:{mobile?:boolean;reviewer:boolean;waiting:number}){
  const path=usePathname();
  return <nav aria-label="Sections" className="rail-nav flex flex-1 flex-col">{sections.map(([url,label,Icon])=>{
    if(url==="/review"&&!reviewer)return null;
    const link=<Link href={url} aria-current={path===url||path.startsWith(url+"/")?"page":undefined}><Icon size={17}/>{label}{url==="/review"&&waiting>0&&<span className="nav-count">{waiting}<span className="sr-only"> waiting</span></span>}</Link>;
    return <div key={url} className={url==="/settings"?"mt-auto pt-8":undefined}>{groups[url]&&<div className="micro">{groups[url]}</div>}
      {mobile?<SheetClose asChild>{link}</SheetClose>:link}</div>;
  })}</nav>;
}
