import Link from "next/link";
import {readCareer} from "@/services/career";
import {Tracker} from "@/components/profile/tracker";
import {PageHeader} from "@/components/shell/page-header";
import {requireViewer} from "../viewer";
export const metadata={title:"Applications"};
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;
export default async function Applications(){
 const {applications}=await readCareer(await requireViewer());
 return <><PageHeader title="Applications">Track your progress and follow-ups privately. You submit applications directly to employers.</PageHeader>
 {!applications.length&&<div className="chapter"><h2>Nothing tracked yet</h2><p>Open an offer and choose &ldquo;Track this offer&rdquo; to add it here.</p><Link className="solid mt-6" href="/opportunities">See live offers</Link></div>}
 {applications.map(a=><article id={"entry-"+a.jobId} key={a.jobId} className="chapter">
 <span className="micro">{a.stage}{a.due?" · Follow-up due":""}{a.role?.isFictional?" · Demo":""}</span>
 <h2>{a.role?<Link href={a.role.href}>{a.role.title} ↗</Link>:"Listing unavailable"}</h2>
 <p>{a.next}</p><Tracker jobId={a.jobId} entry={a}/></article>)}</>;
}
