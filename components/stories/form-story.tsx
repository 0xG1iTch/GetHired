import Link from "next/link";
import { DoorOpen, Flag, ListOrdered, MessageCircleQuestion } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { logoOf } from "@/lib/brand";
import type { FormStory } from "@/lib/survey";

const ASKED = 4; // the rest is one tap away, so a card stays short
/** One anonymous answer from our student form. Never mixed up with a story its author published here. */
export function FormStoryCard({ story, linked }: { story: FormStory; linked?: boolean }) {
  const rows = [
    ["Also asked about", story.asked.slice(ASKED).join(", ")], ["How they prepared", story.prepared.join(", ")],
    ["What helped", story.helped?.join(", ")], ["What they had to learn", story.learned?.join(", ")], ["Diploma", story.diploma],
  ].filter(([, value]) => value);
  return <>
    <h3 className="flex items-center gap-3 text-lg font-semibold">{linked && <CompanyLogo name={story.where} logo={story.companyId && logoOf(story.companyId)} size="sm" />}{linked && story.companyId ? <Link href={`/companies/${encodeURIComponent(story.companyId)}`} className="inline-block min-h-6 underline underline-offset-4">{story.where}</Link> : story.where}</h3>
    <p className="tags mt-1"><span>{story.kind === "work" ? "Worked there" : "Applied"}</span><span>{story.role}</span>{!linked && <span>Anonymous, from our student form</span>}</p>
    {story.quote && <blockquote className="story-quote">“{story.quote}”</blockquote>}
    <div className="story-parts">
      {story.route && <div className="story-part" data-wide={story.end ? undefined : ""}><h4><DoorOpen size={16} aria-hidden="true" />{story.kind === "work" ? "How they got in" : "How they applied"}</h4><p>{story.route}</p></div>}
      {story.end && <div className="story-part"><h4><Flag size={16} aria-hidden="true" />How it went</h4><p>{story.end}</p></div>}
      {story.steps.length > 0 && <div className="story-part" data-wide=""><h4><ListOrdered size={16} aria-hidden="true" />The steps</h4><ol className="story-steps">{story.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>}
      {story.asked.length > 0 && <div className="story-part" data-wide=""><h4><MessageCircleQuestion size={16} aria-hidden="true" />Asked about</h4><p className="tags">{story.asked.slice(0, ASKED).map((topic) => <span key={topic}>{topic}</span>)}</p></div>}
    </div>
    {rows.length > 0 && <details className="more"><summary>More about it</summary>
      <dl className="mt-1 grid gap-2">{rows.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl></details>}
  </>;
}
