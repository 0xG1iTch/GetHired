import type { Metadata } from "next";
import { CvPlaces, type CvPlace } from "@/components/cv/cv-places";
import { CvWorkspace, type CvTarget } from "@/components/cv/cv-workspace";
import { PageHeader } from "@/components/shell/page-header";
import { emailRoute } from "@/lib/apply";
import { isComplete, jobsIn, lacksOnlyField, sameJob } from "@/lib/cv-jobs";
import { fieldLabels, periodText } from "@/lib/experience";
import { asks, rolesAsked } from "@/lib/market";
import { roleOfOffer, roles } from "@/lib/roles";
import { readCareer } from "@/services/career";
import { listCompanies } from "@/services/companies";
import { myCv, proofOf } from "@/services/cv";
import { evidence } from "@/services/evidence";
import { listMyExperiences } from "@/services/experiences";
import { identity } from "@/services/identity";
import { recentOffers } from "@/services/market";
import { planProjects } from "@/services/plan";
import { matching } from "@/services/matching";
import { getPreferences } from "@/services/preferences";
import { myPublicProfile } from "@/services/public-profile";
import { listResearch } from "@/services/research";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My CV" };

// Owner: Aymane. Read, score, tailor and write messages. The CV is read and scored in the browser with fixed rules (docs/cv-plan.md). The AI writes about one project at a time and never gets the CV (UX-101).
// `for` is an offer and `company` a company, with or without an open offer: the CV is tailored for it as soon as the page opens.
export default async function CvPage({ searchParams }: { searchParams: Promise<{ for?: string; company?: string }> }) {
  const [viewer, { for: wanted, company: at }] = await Promise.all([requireViewer(), searchParams]);
  const [cv, rows, projects, choice, profile, matches, market, companies, career, worked, own, research] = await Promise.all([myCv(viewer), evidence.listEvidence(viewer), identity.listProjects(viewer), getPreferences(viewer), myPublicProfile(viewer), matching.findOpenings(viewer),
    recentOffers(viewer).catch(() => []), listCompanies(viewer).catch(() => []), readCareer(viewer).catch(() => null), listMyExperiences(viewer).catch(() => []), planProjects(viewer).catch(() => []), listResearch(viewer).catch(() => [])]);
  const path = roles.find((role) => role.id === choice.pathId), tracked = new Set(career?.applications.map((one) => one.jobId)), names = new Map(companies.map((c) => [c.id, c.name]));
  const live = matches.filter((m) => !m.job.isFictional && m.job.requiredSkills.length), first = (id: string) => Number(id === wanted) * 2 + Number(tracked.has(id));
  const offers = live.map((m, i) => ({ m, i })).sort((a, b) => first(b.m.job.id) - first(a.m.job.id) || a.i - b.i).slice(0, 25);
  const open = Map.groupBy(matches.filter((m) => !m.job.isFictional), (m) => m.job.companyId), written = (id: string) => (open.get(id) ?? []).map(({ job: { title, educationText } }) => ({ title, educationText }));
  // A company is read from what it asked for lately, in the student's own kind of work when it hires for that.
  const hiring = Map.groupBy(market.filter((job) => job.requiredSkills.length && names.has(job.companyId)), (job) => job.companyId);
  const forCompany = (id: string): CvTarget => { const all = hiring.get(id) ?? [], own = all.filter((job) => roleOfOffer(job)?.id === path?.id), jobs = own.length ? own : all, name = names.get(id)!, role = own.length || !jobs.length ? path : rolesAsked(jobs)[0]?.role;
    return { id: `company:${id}`, group: "company", label: name, role: role?.title ?? null, skills: jobs.length ? asks(jobs).slice(0, 8).map((ask) => ask.skill) : (path ?? roles[0]).coreSkills, company: { id, name }, offer: null, written: written(id) }; };
  const targets: CvTarget[] = [
    ...offers.map(({ m: { job } }): CvTarget => { const name = names.get(job.companyId) ?? "this company"; return { id: job.id, group: "offer", label: job.title, tracked: tracked.has(job.id), role: roleOfOffer(job)?.title ?? null, skills: job.requiredSkills, company: { id: job.companyId, name }, offer: { title: job.title, to: emailRoute(job.applyUrl)?.address ?? "" }, written: written(job.companyId) }; }),
    ...[...new Set([...(at && names.has(at) ? [at] : []), ...hiring.keys()])].map(forCompany).sort((a, b) => a.label.localeCompare(b.label)),
    ...roles.map((role): CvTarget => ({ id: role.id, group: "role", label: role.title, role: role.title, skills: role.coreSkills, company: null, offer: null })),
  ];
  const start = targets.find((one) => one.id === wanted) ?? targets.find((one) => at && one.id === `company:${at}`) ?? targets.find((one) => one.tracked) ?? targets.find((one) => one.id === path?.id) ?? targets[0];
  const today = new Date().toISOString().slice(0, 10), jobs = jobsIn(cv?.body ?? "", companies, new Date().getFullYear()).map((job, at): CvPlace => { const row = worked.find((one) => sameJob(job, one));
    return { at, role: job.role, company: job.company, companyId: job.companyId, period: job.year ? periodText({ startedOn: job.from, endedOn: job.to, currentlyWorking: job.current, year: job.year }) : "", field: job.field && fieldLabels[job.field], ready: isComplete(job, today) || lacksOnlyField(job, today), saved: row ? { id: row.id, counted: row.aggregateConsent ? row.historyConsent ? "all" : "number" : null, hasStory: !!row.story.label } : null }; });
  return <><PageHeader title="My CV">{cv ? "Check it, fix it, send it. Everything follows the place you apply to." : "Add it once. You get a score, better lines, and a version for every offer and company."}</PageHeader>
    <CvWorkspace demand={{ of: market.length, asked: Object.fromEntries(asks(market).map((a) => [a.skill, a.offers])) }} research={research.filter((r) => r.cv)} cv={cv} projects={own} targets={targets} first={start.id} proof={proofOf(rows, projects)} role={path?.title ?? null} internship={choice.preferences.engagement === "internship"}
      links={[profile.linkedin, profile.website].filter((link): link is string => !!link)} /><CvPlaces jobs={jobs} has42={viewer.has42} /></>;
}
