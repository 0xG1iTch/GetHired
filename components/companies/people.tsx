import Link from "next/link";
import type { PlacementSummary } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { ReachOut } from "./reach-out";
import "./people.css";

/** Who from 1337 has been there: the count when at least 3 agreed to be counted, the stories, and how to talk to someone. Never a name. */
export function People1337({ company, isFictional, placements, stories, href }: { company: string; isFictional: boolean; placements: PlacementSummary[]; stories: number; href: string }) {
  const counted = placements.filter((p) => p.visible);
  return <section className="people" aria-labelledby="people-title">
    <h2 id="people-title" className="text-2xl font-semibold">1337 at {company}</h2>
    <div className="people-facts">
      {counted.length > 0 ? counted.map((p) => <p key={p.field}><strong>{p.count}</strong><span>{isFictional ? "fictional students" : p.count === 1 ? "student" : "students"} worked here in {fieldLabels[p.field].toLowerCase()}, self-reported</span></p>)
        : <p><strong data-none="">Limited shared history</strong><span>A number appears once 3 students who worked here agree to be counted. Until then, this says nothing about the company. <Link href="/settings/experiences/new" className="underline underline-offset-4">I worked here</Link></span></p>}
      <p>{stories > 0 ? <><strong>{stories} {stories === 1 ? "story" : "stories"}</strong><span>From {stories === 1 ? "a student" : "students"} who worked or applied here. <Link href={href} className="underline underline-offset-4">Read {stories === 1 ? "the story" : "their stories"}</Link></span></> : <><strong data-none="">Tell the next student</strong><span>Worked or interviewed here? <Link href="/settings/experiences/new" className="underline underline-offset-4">Share how it went</Link></span></>}</p>
    </div>
    {!isFictional && <ReachOut company={company} />}
  </section>;
}
