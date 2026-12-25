import Link from "next/link";
import { BadgeCheck, Dumbbell, ExternalLink, GraduationCap, Hammer } from "lucide-react";
import { basics, bookFor, practiceSites, projectFor, type ProjectIdea, resourcesFor } from "@/lib/learn";
import type { Research } from "@/lib/research";
import type { Role } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { askedAlgorithms } from "@/lib/survey";
import { exercise } from "@/services/exercises";
import { CodingPractice } from "./coding-practice";

const out = (url: string, title: string) => <a key={url} href={url} target="_blank" rel="noreferrer">{title} <ExternalLink size={14} aria-hidden="true" /></a>;

/** Where the student stands, in one look: what they show, what comes next, and where it leads. */
export function HaveNext({ have, next, to }: { have: string[]; next: string[]; to: { id: string; title: string; score: number } | null }) {
  return <dl className="have-next">
    <div data-have=""><dt>You have</dt><dd>{have.slice(0, 6).map((skill) => <span key={skill}>{skillLabel(skill)}</span>)}{have.length > 6 && <Link href="/settings/projects">and {have.length - 6} more</Link>}{!have.length && <Link href="/settings/projects">Confirm your first skill</Link>}</dd></div>
    <div data-next=""><dt>Learn next</dt><dd>{next.slice(0, 3).map((skill, i) => <span key={skill}>{i + 1}. {skillLabel(skill)}</span>)}{!next.length && "It appears once we know your skills."}</dd></div>
    <div><dt>It leads to</dt><dd>{to ? <Link href={`/roadmap/${to.id}`}>{to.title}, {Math.round(to.score)}% today</Link> : <Link href="/settings/career">Choose a role</Link>}</dd></div>
  </dl>;
}
/** A project with an end: what to build, what proves it works, and where to start. */
export function Idea({ idea }: { idea: ProjectIdea }) {
  return <><strong>{idea.title}</strong><p>{idea.what}</p><p className="idea-proof"><b>Show it works:</b> {idea.proof}</p><p>{out(idea.start.url, idea.start.title)}</p></>;
}
/** One piece of advice from the market, with the facts and sources behind it one tap away. `here` comes from the real offers in Morocco. */
export function MarketNow({ here, research }: { here: string | null; research: Research[] }) {
  return <div className="market-now"><p><b>One project that uses AI and proves it works beats five small exercises.</b> {here}</p>
    {research.length > 0 && <details><summary>What research in Morocco says</summary>
      <ul>{research.map((one) => <li key={one.id}>{one.title}. {out(one.url, one.source)}</li>)}</ul>
      <p>The advice is ours. No employer wrote it as a rule.</p></details>}</div>;
}
/** One skill in three steps: learn it, practise it, build with it. Our own suggestions, never an employer's list. */
export function LearnSkill({ skill, roleId, children }: { skill: string; roleId?: string | null; children?: React.ReactNode }) {
  const links = resourcesFor(skill), idea = projectFor(skill, roleId), book = bookFor(skill);
  return <dl className="learn">
    <div><dt><GraduationCap size={17} aria-hidden="true" />1. Learn</dt><dd className="learn-links">{links.map((l) => out(l.url, l.title))}{book?.free && !links.some((l) => l.url === book.free) && out(book.free, `${book.title}, free book`)}</dd></div>
    <div><dt><Dumbbell size={17} aria-hidden="true" />2. Practise</dt><dd>{exercise(skill)}</dd></div>
    {idea && <div data-wide=""><dt><Hammer size={17} aria-hidden="true" />3. Build</dt><dd><Idea idea={idea} /></dd></div>}
    <div data-wide=""><dt><BadgeCheck size={17} aria-hidden="true" />Then</dt><dd>Add the project and <Link href="/settings/projects">confirm the skill</Link>. Your scores change at once.</dd></div>
    {children}
  </dl>;
}
/** Algorithms, for the coding test that often comes first. Eight ideas, in the order that suits this student (UX-104). */
export function CodingTests({ userId, role }: { userId: string; role?: Pick<Role, "title" | "field"> }) {
  return <><p className="mt-1 text-muted-foreground">{askedAlgorithms.said} of the {askedAlgorithms.of} students who described their interview were asked about algorithms. Do one problem a day, without AI, and explain it aloud.</p>
    <CodingPractice userId={userId} role={role && { title: role.title, field: role.field }} />
    <p className="learn-links mt-3">{practiceSites.map((l) => out(l.url, l.title))}</p></>;
}
/** The rest of the same step: what every first job here asks for, whatever the skill. */
export function Basics() {
  return <div className="basics">{basics.map((b) => <details key={b.title}><summary><strong>{b.title}</strong><span>{b.why}</span></summary>
    <ul>{b.todo.map((t) => <li key={t}>{t}</li>)}</ul>
    {b.links.length > 0 && <p className="learn-links">{b.links.map((l) => out(l.url, l.title))}</p>}</details>)}</div>;
}
