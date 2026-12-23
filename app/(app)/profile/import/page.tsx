import Link from "next/link";
import { AppError } from "@/lib/contracts";
import { PageHeader } from "@/components/shell/page-header";
import { RepositoryPicker } from "@/components/profile/project-import";
import { importChoices } from "@/services/projects";
import { requireViewer } from "../../viewer";

export const maxDuration = 60; // reading the repositories and one AI request

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const viewer = await requireViewer();
  const page = Math.max(1, Math.min(100, Number((await searchParams).page) || 1));
  let choices;
  try { choices = await importChoices(viewer, page); }
  catch (e) { return <><PageHeader title="Add GitHub projects" /><p role="alert">{e instanceof AppError ? e.message : "GitHub could not be reached. Try again."}</p><Link href="/profile/import" className="underline">Try again</Link></>; }
  return <><PageHeader title="Add GitHub projects">Tick the projects you worked on. We read a few of their public files and suggest your skills. An outside AI service sees short extracts of them.</PageHeader>
    <RepositoryPicker key={page} {...choices} />
    <nav className="mt-5 flex flex-wrap gap-5" aria-label="Repository pages">
      {page > 1 && <Link href={`?page=${page - 1}`} className="underline">Previous page</Link>}
      {choices.repositories.length === 30 && page < 100 && <Link href={`?page=${page + 1}`} className="underline">Next page</Link>}
      <Link href="/profile" className="underline">Back to Projects &amp; skills</Link>
    </nav></>;
}
