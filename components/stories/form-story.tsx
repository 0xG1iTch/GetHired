import Link from "next/link";
import type { FormStory } from "@/lib/survey";

/** One anonymous answer from our student form. Never mixed up with a story its author published here. */
export function FormStoryCard({ story, linked }: { story: FormStory; linked?: boolean }) {
  const rows = [
    [story.kind === "work" ? "How they got in" : "How they applied", story.route], ["Steps", story.steps.join(", then ")], ["Asked about", story.asked.join(", ")], ["How they prepared", story.prepared.join(", ")],
    ["What helped", story.helped?.join(", ")], ["What they had to learn", story.learned?.join(", ")], ["Diploma", story.diploma], ["How it went", story.end],
  ].filter(([, value]) => value);
  return <>
    <h3 className="text-xl font-semibold">{linked && story.companyId ? <Link href={`/companies/${encodeURIComponent(story.companyId)}`} className="underline underline-offset-4">{story.where}</Link> : story.where}</h3>
    <p className="text-sm text-muted-foreground">{story.kind === "work" ? "Worked there" : "Applied"} · {story.role}</p>
    <p className="form-label">Anonymous, collected from our student form</p>
    {story.quote && <blockquote className="quote">“{story.quote}”</blockquote>}
    <dl className="mt-3 grid gap-2">{rows.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl>
  </>;
}
