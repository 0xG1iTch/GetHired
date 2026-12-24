import Link from "next/link";
import { Building2, ClipboardCheck, FileText, Handshake, MessageCircle, Send, type LucideIcon } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { brand, logoOf } from "@/lib/brand";
import type { Job } from "@/lib/contracts";
import { asks } from "@/lib/market";
import { formStoriesAt, waysIn } from "@/lib/survey";
import { listed } from "./role-score";

/** The companies behind some real offers, the ones with the most first, and what they ask for. */
export function Hiring({ offers, names }: { offers: readonly Job[]; names: ReadonlyMap<string, string> }) {
  const hiring = [...Map.groupBy(offers, (job) => job.companyId)].filter(([id]) => names.has(id)).toSorted((a, b) => b[1].length - a[1].length).slice(0, 4);
  return <ul className="hiring">{hiring.map(([id, jobs]) => { const wants = asks(jobs).slice(0, 3).map((a) => a.skill), stories = formStoriesAt(id).length;
    return <li key={id} className="branded" style={brand(id)}><Link href={`/companies/${id}`}><CompanyLogo name={names.get(id)!} logo={logoOf(id)} size="sm" />{names.get(id)}</Link><span>{jobs.length} {jobs.length === 1 ? "offer" : "offers"}{wants.length > 0 && `, asking for ${listed(wants)}`}{stories > 0 && `. ${stories} student ${stories === 1 ? "story" : "stories"}`}</span></li>; })}</ul>;
}

/** From a skill to a job, in the order that works in Morocco: contact before application, papers before the first day.
 * The dates come from PFE listings read on 24 December 2026: Cnexia (10 September to 10 November), Akkodis (7 December to 7 February), Sofrecom (start in February 2027). */
export function GetIn({ internship }: { internship: boolean }) {
  const told = waysIn.reduce((sum, [, n]) => sum + n, 0);
  const ways: [LucideIcon, string, string, string?, string?][] = [
    [Building2, "Pick two or three companies", internship ? "PFE offers open from September to February." : "See what each one asks for and how it hires.", "/companies", "All companies"],
    [MessageCircle, "Talk to someone who works there", "The company page finds people from your school and writes a first message.", "/events", "Or meet teams at an event"],
    [Handshake, "Ask to be referred", "Send them the exact offer and the project that fits it."],
    [Send, "Apply on the company's own site", "With or without a referral. Then track it and set a day to follow up.", "/opportunities", "Live offers"],
    [ClipboardCheck, "Prepare for that company", "Read its student stories, then rehearse.", "/agent", "Practise with the agent"],
    ...(internship ? [[FileText, "Get your papers ready", "Ask your school early for the internship agreement (convention de stage)."] as [LucideIcon, string, string]] : []),
  ];
  return <>
    <ol className="ways">{ways.map(([Icon, title, text, href, label], i) => <li key={title}><span aria-hidden="true"><Icon size={19} /></span>
      <strong>{i + 1}. {title}</strong><p>{text}</p>{href && <Link href={href}>{label}</Link>}</li>)}</ol>
    <h3 className="get-in-title">How {told} students got in</h3>
    <ul className="routes">{waysIn.map(([route, n]) => <li key={route}>{route}<b>{n}</b></li>)}</ul>
    <p className="mt-2"><Link href="/stories" className="inline-block min-h-6 text-primary underline underline-offset-4">Read their stories</Link></p>
  </>;
}
