import Link from "next/link";
import type { FormStory } from "@/lib/survey";

const ASKED = 4; // the rest is one tap away, so a card stays short
/** One anonymous answer from our student form. Never mixed up with a story its author published here. */
export function FormStoryCard({ story, linked }: { story: FormStory; linked?: boolean }) {
  const rows = [
    ["Also asked about", story.asked.slice(ASKED).join(", ")], ["How they prepared", story.prepared.join(", ")],
    ["What helped", story.helped?.join(", ")], ["What they had to learn", story.learned?.join(", ")], ["Diploma", story.diploma],
  ].filter(([, value]) => value);
  return <>
    <h3 className="text-lg font-semibold">{linked && story.companyId ? <Link href={`/companies/${encodeURIComponent(story.companyId)}`} className="inline-block min-h-6 underline underline-offset-4">{story.where}</Link> : story.where}</h3>
    <p className="text-sm text-muted-foreground">{story.kind === "work" ? "Worked there" : "Applied"} · {story.role}{!linked && " · Anonymous, from our student form"}</p>
    {story.quote && <blockquote className="story-quote">“{story.quote}”</blockquote>}
    {story.route && <div className="story-part"><h4>{story.kind === "work" ? "How they got in" : "How they applied"}</h4><p>{story.route}</p></div>}
    {story.steps.length > 0 && <div className="story-part"><h4>The steps</h4><ol className="story-steps">{story.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>}
    {story.asked.length > 0 && <div className="story-part"><h4>Asked about</h4><p className="tags">{story.asked.slice(0, ASKED).map((topic) => <span key={topic}>{topic}</span>)}</p></div>}
    {story.end && <div className="story-part"><h4>How it went</h4><p>{story.end}</p></div>}
    {rows.length > 0 && <details className="mt-3"><summary className="w-fit cursor-pointer py-2 text-sm underline underline-offset-4">More about it</summary>
      <dl className="mt-1 grid gap-2">{rows.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl></details>}
  </>;
}
