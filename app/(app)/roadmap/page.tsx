import type { Metadata } from "next";
import Link from "next/link";
import { AskBars } from "@/components/companies/asks";
import { RoleMap } from "@/components/paths/role-map";
import { RoleScore, shownText, stepText } from "@/components/paths/role-score";
import { Stages } from "@/components/paths/stages";
import { GoalForm } from "@/components/profile/tracker";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { asks, rising } from "@/lib/market";
import { skillLabel } from "@/lib/skills";
import { stages } from "@/lib/stages";
import { readCareer } from "@/services/career";
import { careerMap } from "@/services/career-map";
import { listMyExperiences } from "@/services/experiences";
import { recentOffers } from "@/services/market";
import { allowedSkills } from "@/services/paths";
import { showsOf } from "@/services/roles";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Career roadmap" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;
const link = "text-primary underline underline-offset-4";

// Owner: Aymane. Where this student stands, where they can go and what to learn next, on one page (ARCH-35).
export default async function RoadmapPage() {
  const viewer = await requireViewer();
  const [{ standings, choice, rows }, career, experiences, market] = await Promise.all([
    careerMap(viewer), readCareer(viewer), listMyExperiences(viewer), recentOffers(viewer).catch(() => [])]);
  const up = rising(market, new Date().toISOString().slice(0, 10));
  const chosen = standings.find((role) => role.id === choice.pathId);
  const shown = showsOf(rows), started = shown.size > 0;
  const { goal, goalMet, applications } = career;
  const plan = started || goal ? career.plan : []; // with no skill confirmed, a suggestion would be a guess
  return <>
    <PageHeader title="Career roadmap">From what you can do today to your first internship or job. Pick where you want to go, and we show what is missing.</PageHeader>
    <Stages stages={stages({ skills: shown.size, path: chosen?.title, goal: goal?.skill, suggested: plan[0]?.skill,
      applications: applications.length, worked: experiences.filter((e) => e.startedWork).length })} />
    <section id="map" aria-labelledby="map-title" className="map-section">
      <h2 id="map-title">Where you can go</h2>
      <p>{started ? "Each score says how close your confirmed skills are to that work. Choose a role to see the way there." : "Every score starts at 0. Confirm your skills and the map shows which roles you are closest to."} <Link href="/settings/career" className={link}>Change my preferences</Link></p>
      <RoleMap roles={standings} chosen={choice.pathId} />
    </section>
    <section id="next" aria-labelledby="next-title" className="mt-12">
      <h2 id="next-title" className="text-2xl font-semibold">What to learn next</h2>
      <p className="mt-1 mb-4 text-muted-foreground">Short weekly steps for one skill at a time. Leave it on Automatic and we use the skills your job matches ask for.</p>
      <GoalForm skills={[...allowedSkills].sort()} goal={goal} />
      {goalMet && <p className="my-5">Goal reached. You have confirmed evidence for {skillLabel(goal?.skill ?? "")}.</p>}
      {!plan.length && <Note title="No steps yet" href="/settings/projects" action="Check my skills">Pick a priority skill above, or confirm the skills your projects show and we choose the most useful ones for you.</Note>}
      {plan.map((item) => <article key={item.skill} className="chapter"><span className="micro">Week {item.week}</span><h3 className="text-xl font-semibold">{skillLabel(item.skill)}</h3>
        <ol className="list-decimal space-y-2 pl-5">{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">{item.sources.map((s) => <Link key={s.jobId} className={link} href={s.href}>{s.title}{s.isFictional ? " (demo)" : ""}</Link>)}</div></article>)}
      {plan.length > 0 && <p className="mt-4">Learned it? <Link href="/settings/projects" className={link}>Confirm it in Projects & skills</Link></p>}
    </section>
    {market.length > 0 && <section aria-labelledby="market" className="mt-12">
      <h2 id="market" className="text-2xl font-semibold">What the market asks for now</h2>
      <p className="mt-1 text-muted-foreground">Counted from {market.length} real tech offers in Morocco. Choose a skill to see who asks for it.</p>
      <AskBars asks={asks(market)} of={market.length} shown={new Set(shown.keys())} max={10} />
      {up.length > 0 && <p className="mt-4"><strong>Asked for more in the last 3 weeks:</strong> {up.map((a) => skillLabel(a.skill)).join(", ")}.</p>}
    </section>}
    <section aria-labelledby="all" className="mt-12">
      <h2 id="all" className="text-2xl font-semibold">All {standings.length} roles, {started ? "closest first" : "in no special order"}</h2>
      <p className="mt-1 text-muted-foreground">Nobody reaches 100, because the last points come from doing the job.</p>
      <ol className="role-list">{standings.map((role) => <li key={role.id}>
        <div className="min-w-0">
          <h3><Link href={`/roadmap/${role.id}`}>{role.title}</Link>{role.id === chosen?.id && <span className="micro"> Your path</span>}</h3>
          <p>{role.about}</p>
          {role.shown.length > 0 && <p className="why"><b>You show</b> {shownText(role.shown, 3)}</p>}
          {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
        </div>
        <RoleScore score={role.score} />
      </li>)}</ol>
    </section>
  </>;
}
