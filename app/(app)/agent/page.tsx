import { loadCareer } from "@/services/career";
import { listCompanies } from "@/services/companies";
import { skillBoard } from "@/services/evidence";
import { sourcePolicies } from "@/services/jobs";
import { careerPaths } from "@/services/paths";
import { improvements, roleProof } from "@/services/ranking";
import { roleStandings } from "@/services/roles";
import { workspace } from "@/services/workspace";
import { requireViewer } from "../viewer";
import { Workspace } from "./workspace";
import "./workspace.css";

export const metadata = { title: "Career agent" };

export default async function AgentPage() {
  const viewer = await requireViewer();
  const [snapshot, policies, companies, cards] = await Promise.all([loadCareer(viewer, undefined, true), sourcePolicies(viewer), listCompanies(viewer), skillBoard(viewer)]);
  const { choice, rows, projects, feedback, summary } = snapshot;
  const names = Object.fromEntries(companies.map(c => [c.id, c.name]));
  const { moves, shortlist, questions, active, due } = workspace(snapshot, names);
  // One numbered list: the offers they can apply to, then the ones with a condition to check, each with its score and proof.
  const student = { path: careerPaths.find(p => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences };
  const offers = [...shortlist.map(s => s.match), ...questions].slice(0, 50).map(match => {
    const { skills, tasks } = roleProof(match.job, rows, projects);
    return { match, shown: [...skills, ...tasks].filter(p => p.projects), gain: improvements(match, student)[0] ?? null };
  });
  const guide = { choice, rows, projects, cards, standings: roleStandings(rows, projects) };
  const sources = Object.fromEntries(policies.map(p => [p.id, p.attribution]));
  const skipped = feedback.map(f => {
    const job = snapshot.matches.find(m => m.job.id === f.id)?.job;
    return { ...f, title:job ? (job.isFictional ? "Demo · " : "") + job.title : undefined };
  });
  return <Workspace feedback={skipped} ready={shortlist.length} {...{guide, moves, offers, active, due, sources, names}}
    path={summary.path} goal={summary.goal?.skill} />;
}
