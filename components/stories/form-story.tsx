import { DoorOpen, Flag, Lightbulb, ListOrdered, MessageCircleQuestion } from "lucide-react";
import { TeamMark } from "@/components/ui/marks";
import { type CollectedStory, sources } from "@/lib/collected";
import type { FormStory } from "@/lib/survey";
import "./stories.css";

export const didText = { work: "Worked there", application: "Applied" } as const;
const ASKED = 4; // the rest is one tap away, so a card stays short
/** What one student told us in our form, without the heading: a list row already has it. */
export function FormStoryBody({ story }: { story: FormStory }) {
  const rows = [
    ["Also asked about", story.asked.slice(ASKED).join(", ")], ["How they prepared", story.prepared.join(", ")],
    ["What helped", story.helped?.join(", ")], ["What they had to learn", story.learned?.join(", ")], ["Diploma", story.diploma],
  ].filter(([, value]) => value);
  return <>
    {story.quote && <blockquote className="story-quote">“{story.quote}”</blockquote>}
    <div className="story-parts">
      {story.route && <div className="story-part" data-wide={story.end ? undefined : ""}><h4><DoorOpen size={16} aria-hidden="true" />{story.kind === "work" ? "How they got in" : "How they applied"}</h4><p>{story.route}</p></div>}
      {story.end && <div className="story-part"><h4><Flag size={16} aria-hidden="true" />How it went</h4><p>{story.end}</p></div>}
      {story.steps.length > 0 && <div className="story-part" data-wide=""><h4><ListOrdered size={16} aria-hidden="true" />The steps</h4><ol className="story-steps">{story.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>}
      {story.asked.length > 0 && <div className="story-part" data-wide=""><h4><MessageCircleQuestion size={16} aria-hidden="true" />Asked about</h4><p className="tags">{story.asked.slice(0, ASKED).map((topic) => <span key={topic}>{topic}</span>)}</p></div>}
      {story.advice && <div className="story-part" data-wide=""><h4><Lightbulb size={16} aria-hidden="true" />Their advice</h4><p>{story.advice}</p></div>}
    </div>
    {rows.length > 0 && <details className="more"><summary>More about it</summary>
      <dl className="mt-1 grid gap-2">{rows.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl></details>}
  </>;
}

/** One anonymous answer from our student form. Never mixed up with a story its author published here. */
export const FormStoryCard = ({ story }: { story: FormStory }) => <>
  <h3 className="text-lg font-semibold">{story.where}</h3>
  <p className="tags mt-1"><span>{didText[story.kind]}</span><span>{story.role}</span><span>Anonymous, from our student form</span></p>
  <FormStoryBody story={story} />
</>;

const whoOf = (s: CollectedStory) => [s.from1337 === null ? null : s.from1337 ? "1337 student" : "Not a 1337 student", s.year].filter(Boolean).join(", ");
/** Where a collected story comes from, then the story in our words. A published one links to the page its author wrote. */
export const TeamStoryBody = ({ story }: { story: CollectedStory }) => <>
  <p className="text-sm text-muted-foreground">{sources[story.source]}{story.link && <>: <a href={story.link} target="_blank" rel="noreferrer nofollow" className="underline underline-offset-4">read the original</a></>}. {whoOf(story) && `${whoOf(story)}. `}In our words, without a name.</p>
  <FormStoryBody story={story} />
</>;
export const TeamStoryCard = ({ story }: { story: CollectedStory }) => <>
  <p><TeamMark /><strong>{didText[story.kind]}</strong> · {story.role}</p>
  <TeamStoryBody story={story} />
</>;
