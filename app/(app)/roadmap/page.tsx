import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { AskBars } from "@/components/companies/asks";
import { CompanyLogo } from "@/components/companies/logo";
import { CareerFinder, type SeenName } from "@/components/paths/career-finder";
import { GetIn, Hiring } from "@/components/paths/get-in";
import { Basics, CodingTests, HaveNext, LearnSkill, MarketNow } from "@/components/paths/learn";
import { RoleScore, shownText, stepText, listed } from "@/components/paths/role-score";
import { Stages } from "@/components/paths/stages";
import { GoalForm } from "@/components/profile/tracker";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { PageTabs } from "@/components/shell/page-tabs";
import { logoOf } from "@/lib/logos";
import { whyNext } from "@/lib/career";
import { asks, rising, rolesAsked } from "@/lib/market";
import { jobNameIn } from "@/lib/job-names";
import { roleById, roleOfOffer } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { stages } from "@/lib/stages";
import { readCareer } from "@/services/career";
import { listResearch } from "@/services/research";
import { careerMap } from "@/services/career-map";
import { listCompanies } from "@/services/companies";
import { listMyExperiences } from "@/services/experiences";
import { recentOffers } from "@/services/market";
import { allowedSkills } from "@/services/paths";
import { showsOf, startWith } from "@/services/roles";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Career roadmap" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;
const FIRST = 6, link = "text-primary underline underline-offset-4";

// Owner: Aymane. Where this student stands, where they can go and what to learn next, on one page (ARCH-35).
export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  const [viewer, { name }] = await Promise.all([requireViewer(), searchParams]);
  const [{ standings, choice, rows }, career, experiences, market, companies, research] = await Promise.all([
    careerMap(viewer), readCareer(viewer), listMyExperiences(viewer), recentOffers(viewer).catch(() => []), listCompanies(viewer).catch(() => []), listResearch(viewer).catch(() => [])]);
  const named = new Map(companies.map((c) => [c.id, c.name]));
  const today = new Date().toISOString().slice(0, 10), up = rising(market, today);
  const topAsked = asks(market).slice(0, 4).map((ask) => ask.skill);
  const seen: SeenName[] = [...Map.groupBy(market.filter((job) => jobNameIn(job.title)), (job) => jobNameIn(job.title)!.id)].map(([id, jobs]) => ({ id, offers: jobs.length,
    open: jobs.filter((job) => !job.expiresOn || job.expiresOn >= today).slice(0, 3).map((job) => ({ id: job.id, title: job.title, company: named.get(job.companyId) ?? "Company", companyId: job.companyId })) }));
  const chosen = standings.find((role) => role.id === choice.pathId);
  const shown = showsOf(rows), started = shown.size > 0;
  const { goal, goalMet, applications } = career;
  const plan = started || goal ? career.plan : []; // with no skill confirmed, a suggestion would be a guess
  const ordered = startWith(standings, plan.map((item) => item.skill), asks(market)), hiring = chosen ? market.filter((job) => roleOfOffer(job)?.id === chosen.id) : [];
  const lately = new Map(rolesAsked(market).map(({ role, offers }) => [role.id, offers]));
  const row = (role: (typeof ordered)[number]) => <li key={role.id}>
    <div className="min-w-0">
      <h3><Link href={`/roadmap/${role.id}`}>{role.title}</Link>{role.id === chosen?.id && <span className="micro"> Your path</span>}</h3>
      <p>{role.about}</p>
      {role.shown.length > 0 && <p className="why"><b>You show</b> {shownText(role.shown, 3)}</p>}
      {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
      {lately.has(role.id) && <p className="why"><b>Offers lately</b> {lately.get(role.id)}</p>}
    </div>
    <RoleScore score={role.score} />
  </li>;
  const map = <>
    <CareerFinder key={name} roles={ordered} chosen={choice.pathId} seen={seen} first={name} intro={<>
      <h2 id="map-title">Where you can go</h2>
      <p>{started ? "Each score says how close your confirmed skills are to that work. Choose a role to see the way there." : "Every score starts at 0%. Confirm your skills and the map shows which roles you are closest to."} <Link href="/settings/career" className={link}>Change my preferences</Link></p>
    </>} />
    <details id="all" className="fold" open={!chosen}><summary><h2>All {standings.length} roles, {started ? "closest first" : "in no special order"}</h2></summary>
      <p className="text-muted-foreground">Nobody reaches 100%, because the last points come from doing the job.</p>
      <ol className="role-list">{ordered.slice(0, FIRST).map(row)}</ol>
      <details><summary className="w-fit cursor-pointer py-3 underline underline-offset-4">Show the other {ordered.length - FIRST} roles</summary><ol className="role-list" start={FIRST + 1}>{ordered.slice(FIRST).map(row)}</ol></details>
    </details>
  </>;
  const learnTab = <section id="next" aria-labelledby="next-title">
      <h2 id="next-title" className="text-2xl font-semibold">Learn what is missing</h2>
      <HaveNext have={[...shown.keys()]} next={plan.map((item) => item.skill)} to={chosen ?? ordered[0] ?? null} />
      <MarketNow here={topAsked.length ? `In Morocco, the ${market.length} offers we read lately ask most for ${listed(topAsked, 4)}.` : null} research={research.filter((r) => r.kind === "figure").slice(0, 4)} />
      {goalMet && <p className="mt-2">Goal reached. You have confirmed evidence for {skillLabel(goal?.skill ?? "")}.</p>}
      {!plan.length && <Note title="No skill to suggest yet" href="/settings/projects" action="Check my skills">Confirm the skills your projects show, and we choose the most useful ones for you.</Note>}
      {plan.map((item, i) => <details key={item.skill} className="learn-card" open={i === 0}>
        <summary><strong>{i + 1}. {skillLabel(item.skill)}</strong><span>{whyNext(item)}</span></summary>
        <LearnSkill skill={item.skill} roleId={chosen?.id}>
          {item.sources.length > 0 && <div data-wide=""><dt><Building2 size={17} aria-hidden="true" />Who asks for it</dt><dd className="learn-links">{item.sources.map((s) => <Link key={s.jobId} href={s.href}><CompanyLogo name={named.get(s.companyId) ?? s.title} logo={logoOf(s.companyId)} size="sm" /><span>{s.title}{named.has(s.companyId) && ` at ${named.get(s.companyId)}`}{s.isFictional ? " (demo)" : ""}</span></Link>)}</dd></div>}
        </LearnSkill>
      </details>)}
      <details className="mt-4"><summary className="w-fit cursor-pointer py-2 underline underline-offset-4">{goal ? "Change my priority skill" : "Choose another skill myself"}</summary><GoalForm skills={[...allowedSkills].sort()} goal={goal} /></details>
    </section>;
  const testsTab = <section>
      <h2 id="coding-tests" className="text-2xl font-semibold">Train for coding tests</h2>
      <CodingTests userId={viewer.userId} role={roleById(chosen?.id)} />
      <h3 className="get-in-title">Do these along the way</h3>
      <Basics />
    </section>;
  const getHired = <>
    <section id="get-in" aria-labelledby="get-in-title">
      <h2 id="get-in-title" className="text-2xl font-semibold">How to get into a company</h2>
      <GetIn internship={choice.preferences.engagement === "internship"} />
      {market.length > 0 && <><h3 className="get-in-title">{hiring.length ? `Companies that asked for a ${chosen!.title} lately` : "Companies with the most tech offers lately"}</h3><Hiring offers={hiring.length ? hiring : market} names={named} /></>}
    </section>
    {market.length > 0 && <details className="fold"><summary><h2>What offers in Morocco ask for</h2></summary>
      <p className="text-muted-foreground">Counted from {market.length} real tech offers in Morocco. Choose a skill to see who asks for it.</p>
      <AskBars asks={asks(market)} of={market.length} shown={new Set(shown.keys())} max={10} />
      {up.length > 0 && <p className="mt-4"><strong>Asked for more in the last 3 weeks:</strong> {up.map((a) => skillLabel(a.skill)).join(", ")}.</p>}</details>}
  </>;
  return <>
    <PageHeader title="Career roadmap">What to learn, what to build and how to get into a company, from where you are today.</PageHeader>
    <Stages stages={stages({ skills: shown.size, path: chosen?.title, goal: goal?.skill, suggested: plan[0]?.skill,
      applications: applications.length, sent: applications.filter((a) => a.stage !== "saved").length, worked: experiences.filter((e) => e.startedWork).length })} />
    {/* Four parts, so a student sees where they are and one thing to do at a time (UX-77). */}
    <PageTabs label="Career roadmap" tabs={[
      { id: "where", title: "Map", body: map },
      { id: "learn", title: "Learn", body: learnTab },
      { id: "tests", title: "Coding tests", body: testsTab },
      { id: "hired", title: "Get hired", body: getHired },
    ]} />
  </>;
}
