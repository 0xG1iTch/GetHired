"use client";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import { useState } from "react";
import {Terminal,BriefcaseBusiness,Building2, ChartNoAxesColumn,Milestone,PanelsTopLeft,Route,FolderGit2,BookOpen,Settings,ShieldCheck,MessagesSquare,CircleUser,CalendarDays,FileText,Plug,LockKeyhole,SlidersHorizontal,MessageSquareHeart} from "lucide-react";
import { SheetClose } from "@/components/ui/sheet";

export const sections = [
  ["/agent","Career agent",Terminal],
  ["/roadmap","Career roadmap",Route],
  ["/applications","Applications",PanelsTopLeft],
  ["/cv","My CV",FileText],
  ["/opportunities","Live offers",BriefcaseBusiness],
  ["/market","Job market",ChartNoAxesColumn],
  ["/companies","Companies",Building2],
  ["/stories","Student stories",MessagesSquare],
  ["/events","Events",CalendarDays],
  ["/review","Review",ShieldCheck],
  ["/feedback","Send feedback",MessageSquareHeart],
  ["/settings","Settings",Settings],
] as const;

export const settingsSections = [
  ["/settings","General",SlidersHorizontal,"settings appearance theme light dark sign out session"],
  ["/settings/profile","My profile",CircleUser,"overview summary"],
  ["/settings/projects","Projects & skills",FolderGit2,"evidence repositories import contributions"],
  ["/settings/career","Career preferences",Milestone,"career path salary city location remote availability degree qualifications"],
  ["/settings/experiences","My experiences",BookOpen,"work history interview stories"],
  ["/settings/connections","Connected accounts",Plug,"connections github 42 intra sync"],
  ["/settings/privacy","Privacy & data",LockKeyhole,"sharing consent delete account"],
] as const;

export function findPages(query: string, reviewer: boolean) {
  const term = query.toLowerCase().trim();
  return [
    ...sections.filter(([url]) => url !== "/settings" && (reviewer || url !== "/review"))
      .map(([url,label,Icon]) => [url, label, Icon, url === "/roadmap" ? "career paths map action plan roles goal practise skills next" : url === "/cv" ? "resume ats score tailor messages outreach" : url === "/feedback" ? "idea problem bug report contact help" : undefined] as const),
    ...settingsSections.map(([url,label,Icon,keywords]) => [url, url === "/settings" ? "Settings · General" : label, Icon, keywords] as const),
  ].filter(([,label,,keywords]) => (label + " " + (keywords ?? "")).toLowerCase().includes(term));
}

// Pages the browser may keep for 30 seconds: they load when you point at the link, so the click opens them at once.
const quick = new Set<string>(["/roadmap","/applications","/opportunities","/market","/companies","/events",...settingsSections.map(([url]) => url)]);
function QuickLink({ href, ...props }: React.ComponentProps<typeof Link> & { href: string }) {
  const [soon, setSoon] = useState(false);
  const load = () => setSoon(quick.has(href)), forget = () => setSoon(false);
  return <Link {...props} href={href} prefetch={soon ? true : null} onPointerEnter={load} onPointerDown={load} onFocus={load} onPointerLeave={forget} onBlur={forget} />;
}

export function SettingsNavigation() {
  const path = usePathname();
  const router = useRouter();
  const current = settingsSections.find(([url]) => url === path || (url !== "/settings" && path.startsWith(url + "/")));
  return <nav className="settings-nav" aria-label="Settings">
    <div className="micro">Settings</div>
    <select aria-label="Settings section" value={current?.[0] ?? "/settings"} onChange={e => router.push(e.currentTarget.value)}>
      {settingsSections.map(([url,label]) => <option key={url} value={url}>{label}</option>)}
    </select>
    {settingsSections.map(([url,label,Icon]) => <QuickLink key={url} href={url} aria-current={url === current?.[0] ? "page" : undefined}>
      <Icon size={16} aria-hidden="true"/>{label}
    </QuickLink>)}
  </nav>;
}

const groups:Record<string,string>={"/agent":"Workspace","/opportunities":"Explore","/review":"Reviewer"};
export function Navigation({mobile,reviewer,waiting}:{mobile?:boolean;reviewer:boolean;waiting:number}){
  const path=usePathname();
  return <nav aria-label="Sections" className="rail-nav flex flex-1 flex-col">{sections.map(([url,label,Icon])=>{
    if(url==="/review"&&!reviewer)return null;
    const link=<QuickLink href={url} aria-current={path===url||path.startsWith(url+"/")?"page":undefined}><Icon size={17}/>{label}{url==="/review"&&waiting>0&&<span className="nav-count">{waiting}<span className="sr-only"> waiting</span></span>}</QuickLink>;
    return <div key={url} className={url==="/feedback"?"mt-auto pt-8":undefined}>{groups[url]&&<div className="micro">{groups[url]}</div>}
      {mobile?<SheetClose asChild>{link}</SheetClose>:link}</div>;
  })}</nav>;
}
