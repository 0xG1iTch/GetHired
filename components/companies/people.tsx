import Link from "next/link";
import type { PlacementSummary } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { ReachOut } from "./reach-out";
import "./people.css";

/** Who from 1337 has been there: the count when at least 3 agreed to be counted, the stories, and how to talk to someone. Never a name. */
export function People1337({ company, isFictional, placements, stories, href, noteHref }: { company: string; isFictional: boolean; placements: PlacementSummary[]; stories: number; href: string; noteHref?: string }) {
  const counted = placements.filter((p) => p.visible);
  return <section className="people" aria-labelledby="people-title">
    <h2 id="people-title" className="text-2xl font-semibold">1337 at {company}</h2>
    <div className="people-facts">
      {counted.length > 0 ? counted.map((p) => <p key={p.field}><strong>{p.count}</strong><span>{isFictional ? "fictional students" : p.count === 1 ? "student" : "students"} worked here in {fieldLabels[p.field].toLowerCase()}, self-reported</span></p>)
        : <p><strong data-none="">Limited shared history</strong><span>We show how many 1337 students worked here once 3 of them agree to be counted. <Link href="/settings/experiences/new" className="underline underline-offset-4">I worked here</Link></span></p>}
      {noteHref && <p><strong data-none="">Heard about it?</strong><span>Keep what someone who worked here told you. <Link href={noteHref} className="underline underline-offset-4">I know someone who worked here</Link></span></p>}
      <p>{stories > 0 ? <><strong>{stories} {stories === 1 ? "story" : "stories"}</strong><span>From {stories === 1 ? "a student" : "students"} who worked or applied here. <Link href={href} className="underline underline-offset-4">Read {stories === 1 ? "the story" : "their stories"}</Link></span></> : <><strong data-none="">Tell the next student</strong><span>Worked or interviewed here? <Link href="/settings/experiences/new" className="underline underline-offset-4">Share how it went</Link></span></>}</p>
    </div>
    {!isFictional && <ReachOut company={company} writeHref={(noteHref ?? "#").replace(/#.*$/, "#write")} />}
  </section>;
}
