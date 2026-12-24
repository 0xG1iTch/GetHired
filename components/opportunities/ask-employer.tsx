import { studyAdvice } from "@/lib/opportunity-advice";
import type { Job } from "@/lib/contracts";

export function AskEmployer({ title, text }: Pick<Job, "title"> & { text:string }) {
  return <details className="mt-3"><summary className="cursor-pointer py-2 font-medium">A message you can send them</summary>
    <p className="mt-1">Hello, I&apos;m interested in your {title} opening. {studyAdvice(text)?.question}</p>
  </details>;
}
