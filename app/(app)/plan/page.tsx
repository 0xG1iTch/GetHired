import Link from "next/link";
import {readCareer} from "@/services/career";
import {allowedSkills} from "@/services/paths";
import {GoalForm} from "@/components/profile/tracker";
import {PageHeader} from "@/components/shell/page-header";
import {Note} from "@/components/shell/note";
import {skillLabel} from "@/lib/skills";
import {requireViewer} from "../viewer";
export const metadata={title:"Action plan"};
export default async function Plan(){
 const {plan,goal,goalMet}=await readCareer(await requireViewer());
 return <><PageHeader title="Action plan">Choose a skill and save your goal to get weekly practice steps. Automatic uses the skills your job matches call for.</PageHeader>
 <GoalForm skills={[...allowedSkills].sort()} goal={goal}/>
 {goalMet&&<p className="my-5">Goal reached. You have confirmed evidence for {skillLabel(goal?.skill??"")}.</p>}
 {!plan.length&&<Note title="No plan yet" href="/settings/projects" action="Check my skills">Pick a priority skill above, or confirm the skills your projects show and we choose the most useful ones for you.</Note>}
 {plan.map(item=><article key={item.skill} className="chapter"><span className="micro">Week 0{item.week}</span><h2>{skillLabel(item.skill)}</h2>
 <ol className="list-decimal space-y-2 pl-5">{item.steps.map(step=><li key={step}>{step}</li>)}</ol>
 <div className="mt-5 flex flex-wrap gap-3 text-sm">{item.sources.map(s=><Link key={s.jobId} className="text-primary underline" href={s.href}>{s.title}{s.isFictional?" (demo)":""}</Link>)}</div></article>)}
 <Link href="/settings/projects" className="underline">Confirm a skill in Projects & skills</Link></>;
}
