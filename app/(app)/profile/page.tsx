import Link from "next/link";
import { ManualProjectForm } from "@/components/profile/project-import";
import type { Metadata } from "next";
import { EvidenceManager } from "@/components/profile/evidence-manager";
import { PageHeader } from "@/components/shell/page-header";
import { evidence, getAllowedSkillList } from "@/services/evidence";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Projects & skills" };

// Owner: Mohamed. M3: review, confirm, reject, or add personal skill evidence by hand.
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const viewer = await requireViewer();
  const [projects, rows] = await Promise.all([
    identity.listProjects(viewer),
    evidence.listEvidence(viewer),
  ]);

  return (
    <>
      <PageHeader title="Projects & skills">
        Choose a project and confirm the skills you used. Your job matches update when you confirm a skill.
      </PageHeader>
      {saved === "experience" && <p role="status" className="mb-4">Experience saved. Only you can see it, under <Link href="/experiences" className="text-primary underline">My experiences</Link>. If you worked there, you can choose to be counted.</p>}
      <div className="flex flex-wrap gap-4">
        <Link href="/connections" className="text-primary underline">Import from GitHub or 42</Link>
        <Link href="/experiences/new" className="text-primary underline">Add an experience</Link>
      </div>
      {!rows.some(row => row.status === "confirmed") && (
        <p className="mt-6 rounded-lg border border-primary p-5">
          {projects.length ? (
            <>Pick a project you know well and <a href="#manual-heading" className="text-primary underline">add a skill</a> it shows. Your fit scores change right away.</>
          ) : (
            <>No projects yet. <Link href="/profile/import" className="text-primary underline">Choose GitHub repositories</Link> or <Link href="/connections" className="text-primary underline">connect 42</Link> to bring in your work.</>
          )}
        </p>
      )}
      <Link className="solid mt-6" href="/agent">Continue with my career agent ↗</Link>
      <ManualProjectForm />
      <EvidenceManager projects={projects} evidence={rows} skills={getAllowedSkillList()} />
    </>
  );
}
