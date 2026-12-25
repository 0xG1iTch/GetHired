import Link from "next/link";
import { BookOpen, ExternalLink, FolderGit2, Mail, Milestone, Sparkles } from "lucide-react";
import { DemoMark } from "@/components/ui/marks";
import { Identicon } from "@/components/ui/identicon";
import paths from "@/fixtures/paths.json";
import { placesText } from "@/lib/cities";
import { stages, type StudentProfile } from "@/lib/public-profile";
import { skillLabel } from "@/lib/skills";

/** A student as other students see them. The preview in Settings and the page others open are this same card. */
export function StudentCard({ profile: p, level: Title = "h1", demo = false }: { profile: StudentProfile; demo?: boolean; level?: "h1" | "h3" }) {
  const links = [p.intra && ["42 profile", `https://profile.intra.42.fr/users/${p.login}`], p.linkedin && ["LinkedIn", p.linkedin], p.github && ["GitHub", `https://github.com/${p.github}`],
    p.website && [new URL(p.website).hostname.replace(/^www\./, ""), p.website]].filter((l): l is [string, string] => !!l);
  const path = paths.find((one) => one.id === p.path?.id)?.title;
  return <article className="student-card">
    <header><Identicon name={p.login} className="size-14 shrink-0 rounded-md border bg-white" /><div className="min-w-0"><Title>{p.login}</Title><p>{demo && <DemoMark />}{p.about ?? "1337 student"}</p></div></header>
    <section><h2><Mail size={17} aria-hidden="true" />Contact</h2>
      {links.length ? <ul className="student-links">{links.map(([name, href]) => <li key={href}><a href={href} target="_blank" rel="noreferrer">{name}<ExternalLink size={14} aria-hidden="true" /></a></li>)}</ul> : <p>{demo ? "This student is made up. Real ones show the links they chose here." : "This student shows no link."}</p>}</section>
    {p.path && <section><h2><Milestone size={17} aria-hidden="true" />Looking for</h2>
      <p><b>{p.path.engagement === "internship" ? "Internship" : "Job"}{path ? `, ${path}` : ""}</b></p><p>{placesText(p.path.cities)}{p.path.remote ? ", or remote" : ""}</p></section>}
    {p.projects && <section><h2><FolderGit2 size={17} aria-hidden="true" />Projects</h2>{p.projects.length ? <ul className="student-projects">{p.projects.map((one) => <li key={one.name}>
      <div><b>{one.url ? <a href={one.url} target="_blank" rel="noreferrer">{one.name}<ExternalLink size={14} aria-hidden="true" /></a> : one.name}</b><span data-stage={one.stage}>{stages[one.stage]}</span></div>
      {one.about && <p>{one.about}</p>}{one.skills.length > 0 && <small>{one.skills.slice(0, 6).map(skillLabel).join(", ")}</small>}</li>)}</ul> : <p>None yet.</p>}</section>}
    {p.skills && <section><h2><Sparkles size={17} aria-hidden="true" />Skills they confirmed</h2>{p.skills.length ? <p className="tags">{p.skills.map((s) => <span key={s}>{skillLabel(s)}</span>)}</p> : <p>None yet.</p>}</section>}
    {p.stories && <section><h2><BookOpen size={17} aria-hidden="true" />Stories under their name</h2>{p.stories.length ? <ul className="student-links">{p.stories.map((s) => <li key={s.id}><Link href={`/stories#story-${s.id}`}>{s.company}</Link></li>)}</ul> : <p>None yet.</p>}</section>}
  </article>;
}
