import Link from "next/link";
import { ManualProjectForm } from "@/components/profile/project-import";
import type { Metadata } from "next";
import { EvidenceManager } from "@/components/profile/evidence-manager";
import { PageHeader } from "@/components/shell/page-header";
import { evidence, getAllowedSkillList } from "@/services/evidence";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My profile" };

// Owner: Mohamed. M3: review, confirm, reject, or add personal skill evidence by hand.
export default async function ProfilePage() {
  const viewer = await requireViewer();
  const [projects, rows] = await Promise.all([
    identity.listProjects(viewer),
    evidence.listEvidence(viewer),
  ]);

  return (
    <>
      <PageHeader title="My profile">
        Your projects and the skills they show. Only the ones you confirm are used.
      </PageHeader>
      <Link href="/profile/import" className="text-primary underline">Import public GitHub repositories</Link>
      <ManualProjectForm />
      <EvidenceManager projects={projects} evidence={rows} skills={getAllowedSkillList()} />
    </>
  );
}
