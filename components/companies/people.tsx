import Link from "next/link";
import type { PlacementSummary } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { skillLabel } from "@/lib/skills";
import { ReachOut } from "./reach-out";
import { DemoMark } from "@/components/ui/marks";
import "./people.css";

/** Who from 1337 has been there: the count when at least 3 agreed to be counted, the stories, and how to talk to someone. Never a name. */
export function People1337({ company, isFictional, placements, stories, href, tellHref = "/stories/new", writeHref = "#write", hired = [], missed = [], linkedin = null, role = null }: { company: string; isFictional: boolean; placements: PlacementSummary[]; stories: number; href: string; tellHref?: string; writeHref?: string; hired?: { skill: string; mine: boolean }[]; missed?: { skill: string; mine: boolean }[]; linkedin?: string | null; role?: { title: string; names: string[] } | null }) {
  const counted = placements.filter((p) => p.visible);
  return <section className="people" aria-labelledby="people-title">
    <h2 id="people-title" className="text-2xl font-semibold">1337 at {company} {isFictional && <DemoMark />}</h2>
    <div className="people-facts">
      {counted.length > 0 ? counted.map((p) => <p key={p.field}><strong>{p.count}</strong><span>{isFictional ? "fictional students" : p.count === 1 ? "student" : "students"} worked here in {fieldLabels[p.field].toLowerCase()}, self-reported</span></p>)
        : <p><strong data-none="">Limited shared history</strong><span>We show how many 1337 students worked here once 3 of them agree to be counted.</span></p>}
      <p>{stories > 0 ? <><strong>{stories} {stories === 1 ? "story" : "stories"}</strong><span>From {stories === 1 ? "a student" : "students"} who worked or applied here. <Link href={href} className="underline underline-offset-4">Read {stories === 1 ? "the story" : "their stories"}</Link></span></> : <><strong data-none="">No story yet</strong><span>Know something about it? <Link href={tellHref} className="underline underline-offset-4">Tell it</Link>, and your answer for the next interview is ready.</span></>}</p>
    </div>
    {hired.length > 0 && <div className="mt-5 border-t pt-4"><h3 className="font-semibold">Skills students hired here share</h3>
      <ul className="hired">{hired.map(({ skill, mine }) => <li key={skill} data-mine={mine || undefined}>{skillLabel(skill)}<small>{mine ? "you show it" : "to learn"}</small></li>)}</ul>
      <p className="mt-2 text-sm text-muted-foreground">Each one is confirmed by at least 3 students who started here in the last 3 years. Older hires are left out, because tools change fast.</p></div>}
    {missed.length > 0 && <div className="mt-5 border-t pt-4"><h3 className="font-semibold">What refused applicants didn&apos;t show</h3>
      <ul className="hired">{missed.map(({ skill, mine }) => <li key={skill} data-mine={mine || undefined}>{skillLabel(skill)}<small>{mine ? "you show it" : "to learn"}</small></li>)}</ul>
      <p className="mt-2 text-sm text-muted-foreground">What a few students reported in the last 3 years: at least 3 hired here showed each skill, and at least 3 refused here didn&apos;t. It doesn&apos;t prove why anyone was refused, and it is not your chance of being hired.</p></div>}
    {!isFictional && <ReachOut company={company} page={linkedin} role={role} writeHref={writeHref} tellHref={tellHref} />}
  </section>;
}
