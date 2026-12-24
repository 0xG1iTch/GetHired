import Link from "next/link";
import { BadgeCheck, BookOpen, Dumbbell, ExternalLink, GraduationCap, Hammer } from "lucide-react";
import { basics, bookFor, projectFor, resourcesFor } from "@/lib/learn";
import { exercise } from "@/services/exercises";

const out = (url: string, title: string) => <a key={url} href={url} target="_blank" rel="noreferrer">{title} <ExternalLink size={14} aria-hidden="true" /></a>;
/** One skill, ready to work on: where to learn it, an exercise, something to build and a book. Our own suggestions, never an employer's list. */
export function LearnSkill({ skill, roleId, children }: { skill: string; roleId?: string | null; children?: React.ReactNode }) {
  const links = resourcesFor(skill), idea = projectFor(skill, roleId), book = bookFor(skill);
  return <dl className="learn">
    {links.length > 0 && <div><dt><GraduationCap size={17} aria-hidden="true" />Learn it</dt><dd className="learn-links">{links.map((l) => out(l.url, l.title))}</dd></div>}
    <div><dt><Dumbbell size={17} aria-hidden="true" />Practise it</dt><dd>{exercise(skill)}</dd></div>
    {idea && <div><dt><Hammer size={17} aria-hidden="true" />Build with it</dt><dd><strong>{idea.title}.</strong> {idea.what}</dd></div>}
    {book && !links.some((l) => l.url === book.free) && <div><dt><BookOpen size={17} aria-hidden="true" />Read about it</dt><dd>{book.title}, by {book.by}. {book.free && out(book.free, "Free online")}</dd></div>}
    <div data-wide=""><dt><BadgeCheck size={17} aria-hidden="true" />Then show it</dt><dd>Add the project and <Link href="/settings/projects">confirm the skill</Link>. Your scores change at once.</dd></div>
    {children}
  </dl>;
}
/** The rest of the same step: what every first job here asks for, whatever the skill. */
export function Basics() {
  return <div className="basics">{basics.map((b) => <details key={b.title}><summary><strong>{b.title}</strong><span>{b.why}</span></summary>
    <ul>{b.todo.map((t) => <li key={t}>{t}</li>)}</ul>
    {b.links.length > 0 && <p className="learn-links">{b.links.map((l) => out(l.url, l.title))}</p>}</details>)}</div>;
}
