import { studyAdvice } from "@/lib/opportunity-advice";

export function StudyNote({ text, compact = false }: { text: string | null; compact?: boolean }) {
  const advice = studyAdvice(text);
  if (!advice) return compact ? null : <p className="mt-4 text-sm text-muted-foreground">
    No study condition recorded. Check the original listing before applying.
  </p>;
  return <div className="my-3 border-l-2 border-[var(--hot)] pl-3 text-sm wrap-anywhere">
    <strong>{advice.label}</strong>
    <blockquote className="mt-1">“{text}”</blockquote>
    {!compact && <p className="mt-1">{advice.reason} A past 1337 hire cannot confirm this requirement.</p>}
  </div>;
}
