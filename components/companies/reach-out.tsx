"use client";
import { useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { connectionsAt, peopleAt, recruiterWords } from "@/lib/people-links";

function Row({ who, why, href, children }: { who: string; why: string; href: string; children?: ReactNode }) {
  return <li><div><strong>{who}</strong><span>{why}</span>{children}</div>
    <a href={href} target="_blank" rel="noreferrer">LinkedIn<span className="sr-only">: {who}, opens in a new tab</span> <ExternalLink size={15} aria-hidden="true" /></a></li>;
}
/** Who to ask at a company, best chance first (UX-86). Each link opens LinkedIn in the student's own account. We hold no name and no contact. */
export function ReachOut({ company, page, role, writeHref, tellHref }: { company: string; page: string | null; role: { title: string; names: string[] } | null; writeHref: string; tellHref: string }) {
  const [typed, setSchool] = useState("1337"), school = typed.trim() || "1337";
  return <div className="reach">
    <h3 className="font-semibold">Talk to someone who works there</h3>
    <p>Start at 1. If the list is empty, go to the next one.</p>
    <ol>
      <Row who="People you already know" why="Your own connections. Ask them first." href={connectionsAt(company, "first")} />
      <Row who="Friends of friends" why="Someone you know can introduce you." href={connectionsAt(company, "second")} />
      <Row who={`People from ${school}`} why="You share a school, so you have something to talk about." href={peopleAt(company, page, [school])}>
        <label>School<input value={typed} maxLength={60} onChange={(e) => setSchool(e.target.value)} /></label></Row>
      {role && <Row who="People who do the work you want" why={`${role.title}, the role you chose.`} href={peopleAt(company, page, role.names)} />}
      <Row who="Recruiters" why="They know what is open." href={peopleAt(company, page, recruiterWords)} />
    </ol>
    <p>LinkedIn makes these lists in your own account. We never see who you know.</p>
    <p><strong>Send a short first message.</strong> Ask one precise question, not for a job. <a href={writeHref}>A message is ready for you</a>.</p>
    <p><strong>Write down what they say.</strong> <a href={tellHref}>Keep it as a private story</a>, and reread it before you apply.</p>
  </div>;
}
