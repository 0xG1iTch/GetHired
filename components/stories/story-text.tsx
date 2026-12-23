import type { StoryContent } from "@/lib/contracts";

/** The same text for the author's preview, the reviewer and readers, so what is approved is what is read (UX-25). */
export function StoryText({ story }: { story: StoryContent }) {
  const rows = [
    ["How they applied", story.applicationRoute],
    ["Steps", story.stages.join(", ")],
    ["What came up", story.themes.join(", ")],
    ["Technical test", story.assessmentFormat],
    ["Advice", story.advice],
  ].filter(([, value]) => value);
  return (
    <dl className="mt-2 grid gap-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-line break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
