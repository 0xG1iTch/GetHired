import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskBars } from "@/components/companies/asks";
import { AskAgent } from "@/components/paths/ask-agent";
import { Hiring } from "@/components/paths/get-in";
import { Idea, LearnSkill } from "@/components/paths/learn";
import { PersonalPlan } from "@/components/paths/personal-plan";
import { linkText, listed, rounded, RoleScore } from "@/components/paths/role-score";
import { SkillBoard } from "@/components/paths/skill-board";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { PageTabs } from "@/components/shell/page-tabs";
import { BackLink } from "@/components/shell/trail";
import { Button } from "@/components/ui/button";
import { DemoMark } from "@/components/ui/marks";
import { whyNext } from "@/lib/career";
import { fitText } from "@/lib/fit";
import { jobNames } from "@/lib/job-names";
import { askAbout, roleById, roleOfOffer } from "@/lib/roles";
import { asks } from "@/lib/market";
import { booksFor, projectIdeas } from "@/lib/learn";
import { skillLabel } from "@/lib/skills";
import { formStories } from "@/lib/survey";
import { loadCareer } from "@/services/career";
import { careerMap } from "@/services/career-map";
import { listCompanies } from "@/services/companies";
import { recentOffers } from "@/services/market";
import { planProjects } from "@/services/plan";
import { liveFirst } from "@/services/ranking";
import { showsOf, startWith } from "@/services/roles";
import { requireViewer } from "@/app/(app)/viewer";
import { choosePathAction } from "@/app/(app)/paths/actions";

type Props = { params: Promise<{ roleId: string }>; searchParams: Promise<{ chosen?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: roleById((await params).roleId)?.title ?? "Career roadmap" };
}

export default async function CareerRolePage({ params, searchParams }: Props) {
  const viewer = await requireViewer();
  const { roleId } = await params;
  if (!roleById(roleId)) notFound();
  const [{ standings, choice, rows }, career, { chosen }, market, companies, projects] = await Promise.all([careerMap(viewer), loadCareer(viewer).catch(() => null), searchParams, recentOffers(viewer).catch(() => []), listCompanies(viewer).catch(() => []), planProjects(viewer).catch(() => [])]);
  const matches = career?.matches ?? null, planned = career?.hasEvidence || career?.summary.goal ? career.summary.plan : [];
  const offers = matches && liveFirst(matches).filter((match) => roleOfOffer(match.job)?.id === roleId);
  const mine = choice.pathId === roleId, lately = market.filter((job) => roleOfOffer(job)?.id === roleId), asked = asks(lately), role = startWith([standings.find((standing) => standing.id === roleId)!], planned.map((item) => item.skill), asked)[0], usual = new Set([...role.coreSkills, ...role.tasks, ...role.further]);
  const surprise = asked.filter((a) => !usual.has(a.skill) && a.offers * 4 >= lately.length && a.offers > 1).slice(0, 4), told = formStories.filter((story) => story.field === role.field).length;
  const later = role.next.slice(3), fresh = later.filter((step) => !step.again).map((step) => step.skill), repeat = later.filter((step) => step.again).map((step) => step.skill);
  const link = "text-primary underline underline-offset-4", aliases = jobNames.filter((one) => one.mix.some((id) => id === roleId)).slice(0, 4);
  return <>
    <BackLink href="/roadmap" label="Career roadmap" />
    <PageHeader title={role.title}>{role.about}</PageHeader>
    {chosen && mine && <p role="status" className="mb-4">This is now your career path. Your offers are ranked for it. <Link href="/opportunities" className={link}>See my offers</Link></p>}
    {aliases.length > 0 && <p className="mb-5">Offers also hide it behind {aliases.map((one, i) => <span key={one.id}>{i > 0 && (i === aliases.length - 1 ? " and " : ", ")}<Link href={`/roadmap?name=${one.id}#names`} className={`inline-block min-h-6 ${link}`}>{one.name}</Link></span>)}.</p>}
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {mine ? <p className="font-semibold">This is your career path.</p>
        : <form action={choosePathAction} data-use="path"><input type="hidden" name="pathId" value={role.id} /><Button type="submit" className="h-11 px-5">Make this my path</Button></form>}
      <AskAgent className="min-h-11 underline underline-offset-4" question={askAbout(role.title)}>Ask the agent about it</AskAgent>
    </div>
    <PageTabs label={role.title} tabs={[
      { id: "mine", title: "My plan", body: <PersonalPlan key={role.id} userId={viewer.userId} roleId={role.id} title={role.title} projects={projects} shown={[...showsOf(rows).keys()]} /> },
      { id: "level", title: "Your level", body: <>
      <section className="rounded-lg border p-5" aria-labelledby="close">
        <div className="map-head"><h2 id="close" className="text-2xl font-semibold">How close you are</h2><RoleScore score={role.score} size="lg" /></div>
        {!role.shown.length && <Note title="None of its skills is confirmed yet" href="/settings/projects" action="Check my skills">Confirm what your projects show, or start with the first skill under What to add.</Note>}
        <SkillBoard role={role} />
        <p className="mt-4 text-sm text-muted-foreground">Its main skills count for most of the score. Nobody reaches 100%, because the last points come from doing the job.</p>
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="day"><h2 id="day" className="text-2xl font-semibold">A normal day</h2><p className="mt-3">{role.day}</p></section>
      <section className="rounded-lg border p-5" aria-labelledby="next">
        <h2 id="next" className="text-2xl font-semibold">Roles close to it</h2>
        <ul className="role-list">{role.links.map((near) => <li key={near.id}><div className="min-w-0"><h3><Link href={`/roadmap/${near.id}`}>{near.title}</Link></h3><p>{linkText(near)}</p></div><RoleScore score={near.score} size="sm" /></li>)}</ul>
      </section>
      </> },
      { id: "plan", title: "What to add", body: <>
      <section className="rounded-lg border p-5" aria-labelledby="add">
        <h2 id="add" className="text-2xl font-semibold">What to add next</h2>
        {role.next.length > 0 && <p className="mt-1 text-muted-foreground">What your own offers ask for most comes first, then the skills that add the most points.</p>}
        {role.next.slice(0, 3).map((step, i) => { const plan = planned.find((item) => item.skill === step.skill);
          return <details key={step.skill} className="learn-card" open={i === 0}><summary><strong>{i + 1}. {skillLabel(step.skill)}{step.again && " in a second project"}</strong><span>Your score goes from {rounded(role.score)}% to {rounded(step.score)}%. {plan && whyNext(plan)}</span></summary><LearnSkill skill={step.skill} roleId={role.id} /></details>; })}
        {fresh.length > 0 && <p className="mt-4">After that: {fresh.map(skillLabel).join(", ")}.</p>}
        {repeat.length > 0 && <p className="mt-2 text-muted-foreground">Using {listed(repeat, repeat.length)} in a second project also raises your score.</p>}
        {!role.next.length && <p className="mt-3">You show everything we can check. The rest comes from the job itself.</p>}
      </section>
      </> },
      { id: "projects", title: "Projects", body: <>
      <section className="rounded-lg border p-5" aria-labelledby="build">
        <h2 id="build" className="text-2xl font-semibold">Projects that prove it</h2>
        <ul className="ideas">{projectIdeas[role.id].map((idea) => <li key={idea.title}><Idea idea={idea} /><small>Shows {listed(idea.skills, 5)}</small></li>)}</ul>
        <h3 className="get-in-title">Books worth your time</h3>
        <ul className="books">{booksFor([...role.coreSkills, ...role.tasks]).map((book) => <li key={book.title}>{book.free ? <a href={book.free} target="_blank" rel="noreferrer" className={link}>{book.title}</a> : book.title}, by {book.by}{book.free && " (free online)"}</li>)}</ul>
      </section>
      </> },
      { id: "open", title: "Offers", count: offers?.length, body: <>
      <section className="rounded-lg border p-5" aria-labelledby="offers">
        <h2 id="offers" className="text-2xl font-semibold">Open {choice.preferences.engagement}s for this role</h2>
        {!offers ? <p className="mt-3">We could not load the offers. <Link href="/opportunities" className={link}>Open Live offers</Link></p>
          : !offers.length ? <Note title={`No ${choice.preferences.engagement} for it right now`} href="/opportunities" action="See all live offers">We add an offer when the employer publishes one we can check. You can also add one you found.</Note>
          : <ul className="mt-3 grid gap-4">{offers.slice(0, 6).map((match) => <li key={match.job.id}><Link href={`/opportunities/${encodeURIComponent(match.job.id)}`} className={`text-lg ${link}`}>{match.job.title}</Link>
            <p className="text-sm text-muted-foreground">{match.job.isFictional && <DemoMark />}{match.job.city ?? "Morocco"} · {fitText(match)}</p></li>)}</ul>}
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="market">
        <h2 id="market" className="text-2xl font-semibold">What employers ask for now</h2>
        {lately.length && asked.length ? <><p className="mt-2">Counted from {lately.length} real {lately.length === 1 ? "offer" : "offers"} for this role in the last weeks, jobs and internships together. It changes when the offers do.</p>
          <AskBars asks={asked} of={lately.length} shown={new Set(showsOf(rows).keys())} />
          {surprise.length > 0 && <p className="mt-4">Offers also ask for {listed(surprise.map((a) => a.skill), 4)}, which our description of the role doesn&apos;t name.</p>}</>
          : <p className="mt-2">We have no real offer for this role right now, so the skills above come from our own description of it.</p>}
        {lately.length > 0 && <><h3 className="get-in-title">Who asks for it</h3><Hiring offers={lately} names={new Map(companies.map((c) => [c.id, c.name]))} /></>}
        <p className="mt-4"><Link href="/roadmap#get-in" className={`inline-block min-h-6 ${link}`}>How to get into a company</Link></p>
        {told > 0 && <p className="mt-2"><Link href={`/stories?field=${role.field}`} className={`inline-block min-h-6 ${link}`}>Read what students say about this kind of work</Link></p>}
      </section>
      </> },
    ]} />
  </>;
}
