import Link from "next/link";
import {readCareer} from "@/services/career";
import {CompanyLogo} from "@/components/companies/logo";
import { logoOf } from "@/lib/logos";
import {offersToTell} from "@/services/application-story";
import {companyCards} from "@/services/companies";
import {companyNews} from "@/services/company-news";
import {CompanyNews} from "@/components/profile/company-news";
import {Tracker} from "@/components/profile/tracker";
import {PageHeader} from "@/components/shell/page-header";
import {requireViewer} from "../viewer";
export const metadata={title:"Applications"};
// Not kept in the browser's memory: a line about a story must go when its author takes it back (ARCH-60, UX-63).
export default async function Applications(){
 const viewer=await requireViewer();
 // The tracker still opens when these two can't be read.
 const [{applications},news,toTell]=await Promise.all([readCareer(viewer),companyNews(viewer).catch(()=>[]),offersToTell(viewer).catch(()=>[])]), tell=new Set(toTell.map(o=>o.jobId));
 const companies=new Map((await companyCards(viewer,[...new Set(applications.flatMap(a=>a.role?[a.role.companyId]:[]))])).map(c=>[c.id,c.name]));
 return <><PageHeader title="Applications">Track your progress and follow-ups privately. You submit applications directly to employers.</PageHeader>
 <CompanyNews news={news}/>
 {!applications.length&&<div className="chapter"><h2>Nothing tracked yet</h2><p>Open an offer and choose &ldquo;Track this offer&rdquo; to add it here.</p><Link className="solid mt-6" href="/opportunities">See live offers</Link></div>}
 {applications.map(a=><article id={"entry-"+a.jobId} key={a.jobId} className="chapter boxed">
 <span className="micro">{a.stage}{a.due?" · Follow-up due":""}{a.role?.isFictional?" · Demo":""}</span>
 <h2>{a.role?<Link className="underline decoration-1 underline-offset-4" href={a.role.href}>{a.role.title}</Link>:"Listing unavailable"}</h2>
 {a.role&&<p className="flex items-center gap-3 text-muted-foreground"><CompanyLogo name={companies.get(a.role.companyId)??"?"} logo={logoOf(a.role.companyId)} size="sm" />{companies.get(a.role.companyId)}</p>}
 <p>{a.next}</p><Tracker jobId={a.jobId} entry={a} tell={tell.has(a.jobId)}/></article>)}</>;
}
