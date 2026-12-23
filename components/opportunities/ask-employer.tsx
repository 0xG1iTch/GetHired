import type { Job } from "@/lib/contracts";

export function AskEmployer({ title }: Pick<Job, "title">) {
  return <details className="mt-3"><summary className="cursor-pointer py-2 font-medium">A message you can send them</summary>
    <p className="mt-1">Hello, I&apos;m interested in your {title} opening. Could you tell me whether project work from 1337 can count toward the education requirement? I can share a project as an example.</p>
  </details>;
}
