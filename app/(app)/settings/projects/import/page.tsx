import Link from "next/link";
import { AppError } from "@/lib/contracts";
import { BackLink } from "@/components/shell/trail";
import { PageHeader } from "@/components/shell/page-header";
import { RepositoryPicker } from "@/components/profile/project-import";
import { importChoices } from "@/services/projects";
import { requireViewer } from "@/app/(app)/viewer";

export const maxDuration = 60; // reading the repositories and one AI request

export default async function ImportPage() {
  const viewer = await requireViewer();
  let choices;
  try { choices = await importChoices(viewer); }
  catch (e) { return <><PageHeader title="Add GitHub projects" /><p role="alert">{e instanceof AppError ? e.message : "GitHub could not be reached. Try again."}</p><div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><Link href="/settings/connections" className="solid">Connect my accounts</Link><Link href="/settings/projects/import" className="inline-flex min-h-11 items-center underline">Try again</Link></div></>; }
  return <><PageHeader title="Add GitHub projects">Tick the projects you worked on. We read a few of their public files and suggest your skills. An outside AI service sees short extracts of them.</PageHeader>
    <RepositoryPicker {...choices} />
    <div className="mt-5"><BackLink href="/settings/projects" label="Projects &amp; skills" /></div></>;
}
