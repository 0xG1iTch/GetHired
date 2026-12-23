import { loadCareer } from "@/services/career";
import { listCompanies } from "@/services/companies";
import { skillBoard } from "@/services/evidence";
import { sourcePolicies } from "@/services/jobs";
import { allowedSkills, careerPaths, suggestPathsFromEvidence } from "@/services/paths";
import { workspace } from "@/services/workspace";
import { requireViewer } from "../viewer";
import { Workspace } from "./workspace";
import "./workspace.css";

export const metadata = { title: "Career agent" };

export default async function AgentPage() {
  const viewer = await requireViewer();
  const [snapshot, policies, companies, cards] = await Promise.all([loadCareer(viewer, undefined, true), sourcePolicies(viewer), listCompanies(viewer), skillBoard(viewer)]);
  const { choice, rows, projects, feedback, summary } = snapshot;
  const { action, shortlist, questions, active, due } = workspace(snapshot);
  const guide = { choice, rows, projects, cards, paths:careerPaths, skills:[...allowedSkills].sort(),
    suggestions:suggestPathsFromEvidence(rows) };
  const sources = Object.fromEntries(policies.map(p => [p.id, p.attribution]));
  const names = Object.fromEntries(companies.map(c => [c.id, c.name]));
  const skipped = feedback.map(f => {
    const job = snapshot.matches.find(m => m.job.id === f.id)?.job;
    return { ...f, title:job ? (job.isFictional ? "Demo · " : "") + job.title : undefined };
  });
  return <Workspace feedback={skipped} {...{guide, action, shortlist, active, due, questions, sources, names}}
    path={summary.path} goal={summary.goal?.skill} />;
}
