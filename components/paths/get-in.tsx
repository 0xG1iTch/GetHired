import Link from "next/link";
import type { Job } from "@/lib/contracts";
import { asks } from "@/lib/market";
import { formStoriesAt, waysIn } from "@/lib/survey";
import { listed } from "./role-score";

const link = "text-primary underline underline-offset-4";
/** The companies behind some real offers, the ones with the most first, and what they ask for. */
export function Hiring({ offers, names }: { offers: readonly Job[]; names: ReadonlyMap<string, string> }) {
  const hiring = [...Map.groupBy(offers, (job) => job.companyId)].filter(([id]) => names.has(id)).toSorted((a, b) => b[1].length - a[1].length).slice(0, 4);
  return <ul className="hiring">{hiring.map(([id, jobs]) => { const wants = asks(jobs).slice(0, 3).map((a) => a.skill), stories = formStoriesAt(id).length;
    return <li key={id}><Link href={`/companies/${id}`}>{names.get(id)}</Link><span>{jobs.length} {jobs.length === 1 ? "offer" : "offers"}{wants.length > 0 && `, asking for ${listed(wants)}`}{stories > 0 && `. ${stories} student ${stories === 1 ? "story" : "stories"}`}</span></li>; })}</ul>;
}

/** From a skill to a job, in the order that works in Morocco: contact before application, papers before the first day.
 * The dates come from PFE listings read on 24 December 2026: Cnexia (10 September to 10 November), Akkodis (7 December to 7 February), Sofrecom (start in February 2027). */
export function GetIn({ internship }: { internship: boolean }) {
  const told = waysIn.reduce((sum, [, n]) => sum + n, 0);
  return <>
    <ol className="steps">
      <li><strong>Pick two or three companies</strong><span>Each page shows what the company asks for, how it takes applications and what students were asked. {internship && "PFE offers open from September to February, and many start around February. "}<Link href="/companies" className={link}>All companies</Link></span></li>
      <li><strong>Talk to someone who works there</strong><span>The company page finds people from your school on LinkedIn and writes a first message. You can also meet teams at a hackathon. <Link href="/events" className={link}>See the events</Link></span></li>
      <li><strong>Ask to be referred</strong><span>When they answer, send the exact offer and the project that fits it, and ask if they would pass your CV on.</span></li>
      <li><strong>Apply on the company&apos;s own site</strong><span>Do it with or without a referral, and even when no offer is open. Then choose &ldquo;Track this offer&rdquo; and set a day to follow up. <Link href="/opportunities" className={link}>Live offers</Link></span></li>
      <li><strong>Prepare for that company</strong><span>Read its student stories, then rehearse with the agent. <Link href="/agent" className={link}>Open the agent</Link></span></li>
      {internship && <li><strong>Get your papers ready</strong><span>Ask your school for the internship agreement (convention de stage) before you need it. Many companies want it signed before the first day.</span></li>}
    </ol>
    <p className="mt-5"><strong>How {told} students got in:</strong> {waysIn.map(([route, n]) => `${route[0].toLowerCase()}${route.slice(1)} (${n})`).join(", ")}. <Link href="/stories" className={link}>Read their stories</Link></p>
  </>;
}
