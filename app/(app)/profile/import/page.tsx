import Link from "next/link";
import { AppError } from "@/lib/contracts";
import { PageHeader } from "@/components/shell/page-header";
import { RepositoryPicker } from "@/components/profile/project-import";
import { availableRepositories } from "@/services/projects";
import { requireViewer } from "../../viewer";
export default async function ImportPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const viewer = await requireViewer();
  const page = Math.max(1, Math.min(100, Number((await searchParams).page) || 1));
  let repos;
  try { repos = await availableRepositories(viewer, page); }
  catch (e) { return <><PageHeader title="Import public repositories" /><p role="alert">{e instanceof AppError ? e.message : "GitHub could not be reached. Try again."}</p><Link href="/profile/import" className="underline">Try again</Link></>; }
  return <><PageHeader title="Import public repositories">Only your selected public projects are imported. Your confirmed skills remain yours to decide.</PageHeader>
    <RepositoryPicker repos={repos} />
    <nav className="mt-5 flex flex-wrap gap-5" aria-label="Repository pages">
      {page > 1 && <Link href={`?page=${page - 1}`} className="underline">Previous page</Link>}
      {repos.length === 30 && page < 100 && <Link href={`?page=${page + 1}`} className="underline">Next page</Link>}
      <Link href="/profile" className="underline">Back to profile</Link>
    </nav></>;
}
