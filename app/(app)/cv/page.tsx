import type { Metadata } from "next";
import { CvWorkspace, type CvTarget } from "@/components/cv/cv-workspace";
import { PageHeader } from "@/components/shell/page-header";
import { emailRoute } from "@/lib/apply";
import { roles } from "@/lib/roles";
import { companyCards } from "@/services/companies";
import { myCv, proofOf } from "@/services/cv";
import { evidence } from "@/services/evidence";
import { identity } from "@/services/identity";
import { matching } from "@/services/matching";
import { getPreferences } from "@/services/preferences";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My CV" };

// Owner: Aymane. Read, score, tailor and write messages. Everything about the CV is worked out in the browser with fixed rules (docs/cv-plan.md).
export default async function CvPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const [viewer, { for: wanted }] = await Promise.all([requireViewer(), searchParams]);
  const [cv, rows, projects, choice, profile, matches] = await Promise.all([myCv(viewer), evidence.listEvidence(viewer), identity.listProjects(viewer), getPreferences(viewer), myPublicProfile(viewer), matching.findOpenings(viewer)]);
  const live = matches.filter((m) => !m.job.isFictional && m.job.requiredSkills.length), chosen = live.find((m) => m.job.id === wanted);
  const best = [...(chosen ? [chosen] : []), ...live.filter((m) => m !== chosen)].slice(0, 20);
  const names = new Map((best.length ? await companyCards(viewer, [...new Set(best.map((m) => m.job.companyId))]) : []).map((c) => [c.id, c.name]));
  const targets: CvTarget[] = [
    ...roles.map((role) => ({ id: role.id, label: role.title, skills: role.coreSkills, offer: null })),
    ...best.map(({ job }) => { const company = names.get(job.companyId) ?? "this company"; return { id: job.id, label: `${job.title}, ${company}`, skills: job.requiredSkills, offer: { title: job.title, company, companyId: job.companyId, to: emailRoute(job.applyUrl)?.address ?? "" } }; }),
  ];
  const path = roles.find((role) => role.id === choice.pathId);
  return <><PageHeader title="My CV">{cv ? "See its score, put it in the best order for one role, and write to companies." : "Add your CV to get its score, what to improve, and a version for each role."}</PageHeader>
    <CvWorkspace cv={cv} targets={targets} first={chosen?.job.id ?? path?.id ?? roles[0].id} proof={proofOf(rows, projects)} role={path?.title ?? null} internship={choice.preferences.engagement === "internship"}
      links={[profile.linkedin, profile.website].filter((link): link is string => !!link)} /></>;
}
