import { lastCheck } from "@/services/offer-check";
import { loadCareer } from "@/services/career";
import { listCompanies } from "@/services/companies";
import { companyNews } from "@/services/company-news";
import { skillBoard } from "@/services/evidence";
import { sourcePolicies } from "@/services/jobs";
import { careerPaths } from "@/services/paths";
import { improvements, roleProof } from "@/services/ranking";
import { roleStandings, startWith } from "@/services/roles";
import { workspace } from "@/services/workspace";
import { requireViewer } from "../viewer";
import { Workspace } from "./workspace";
import "./workspace.css";

export const metadata = { title: "Career agent" };

export default async function AgentPage() {
  const viewer = await requireViewer();
  const [snapshot, policies, companies, cards, news, check] = await Promise.all([loadCareer(viewer, undefined, true), sourcePolicies(viewer), listCompanies(viewer), skillBoard(viewer), companyNews(viewer).catch(() => []), lastCheck(viewer).catch(() => null)]);
  const { choice, rows, projects, feedback, summary } = snapshot;
  const names = Object.fromEntries(companies.map(c => [c.id, c.name]));
  const { moves, shortlist, active, due, summaryStats } = workspace(snapshot, names);
  // One numbered list, each offer with its score and proof.
  const student = { path: careerPaths.find(p => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences };
  const offers = shortlist.slice(0, 50).map(({ match, advice }) => {
    const { skills, tasks } = roleProof(match.job, rows, projects);
    return { match, advice, shown: [...skills, ...tasks].filter(p => p.projects), gain: improvements(match, student)[0] ?? null };
  });
  const guide = { choice, rows, projects, cards, standings: startWith(roleStandings(rows, projects), summary.plan.map((item) => item.skill)) };
  const sources = Object.fromEntries(policies.map(p => [p.id, p.attribution]));
  const skipped = feedback.map(f => {
    const job = snapshot.matches.find(m => m.job.id === f.id)?.job;
    return { ...f, title:job ? (job.isFictional ? "Demo · " : "") + job.title : undefined };
  });
  return <Workspace checkedAt={check?.finished_at} feedback={skipped} {...{news, guide, moves, offers, active, due, sources, names, summaryStats}}
    path={summary.path} goal={summary.goal?.skill} />;
}
