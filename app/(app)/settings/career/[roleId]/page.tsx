import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskBars } from "@/components/companies/asks";
import { AskAgent } from "@/components/paths/ask-agent";
import { linkText, listed, rounded, RoleScore } from "@/components/paths/role-score";
import { SkillBoard } from "@/components/paths/skill-board";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { Button } from "@/components/ui/button";
import { fitText } from "@/lib/fit";
import { askAbout, roleById, roleOfOffer } from "@/lib/roles";
import { asks } from "@/lib/market";
import { skillLabel } from "@/lib/skills";
import { formStories } from "@/lib/survey";
import { careerMap } from "@/services/career-map";
import { exercise } from "@/services/exercises";
import { recentOffers } from "@/services/market";
import { matching } from "@/services/matching";
import { liveFirst } from "@/services/ranking";
import { showsOf } from "@/services/roles";
import { requireViewer } from "@/app/(app)/viewer";
import { choosePathAction } from "@/app/(app)/paths/actions";

type Props = { params: Promise<{ roleId: string }>; searchParams: Promise<{ chosen?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: roleById((await params).roleId)?.title ?? "Career paths" };
}

export default async function CareerRolePage({ params, searchParams }: Props) {
  const viewer = await requireViewer();
  const { roleId } = await params;
  if (!roleById(roleId)) notFound();
  const [{ standings, choice, rows }, matches, { chosen }, market] = await Promise.all([careerMap(viewer), matching.findOpenings(viewer).catch(() => null), searchParams, recentOffers(viewer).catch(() => [])]);
  const role = standings.find((standing) => standing.id === roleId)!;
  const offers = matches && liveFirst(matches).filter((match) => roleOfOffer(match.job)?.id === role.id);
  const mine = choice.pathId === role.id, lately = market.filter((job) => roleOfOffer(job)?.id === role.id), asked = asks(lately), usual = new Set([...role.coreSkills, ...role.tasks, ...role.further]);
  const surprise = asked.filter((a) => !usual.has(a.skill) && a.offers * 4 >= lately.length && a.offers > 1).slice(0, 4), told = formStories.filter((story) => story.field === role.field).length;
  const later = role.next.slice(3), fresh = later.filter((step) => !step.again).map((step) => step.skill), repeat = later.filter((step) => step.again).map((step) => step.skill);
  const link = "text-primary underline underline-offset-4";
  return <>
    <BackLink href="/settings/career" label="Career paths" />
    <PageHeader title={role.title}>{role.about}</PageHeader>
    {chosen && mine && <p role="status" className="mb-4">This is now your career path. Your offers are ranked for it. <Link href="/opportunities" className={link}>See my offers</Link></p>}
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {mine ? <p className="font-semibold">This is your career path.</p>
        : <form action={choosePathAction}><input type="hidden" name="pathId" value={role.id} /><Button type="submit" className="h-11 px-5">Make this my path</Button></form>}
      <AskAgent className="min-h-11 underline underline-offset-4" question={askAbout(role.title)}>Ask the agent about it</AskAgent>
    </div>
    <div className="mt-8 grid gap-6">
      <section className="rounded-lg border p-5" aria-labelledby="close">
        <div className="map-head"><h2 id="close" className="text-2xl font-semibold">How close you are</h2><RoleScore score={role.score} /></div>
        {!role.shown.length && <Note title="None of its skills is confirmed yet" href="/settings/projects" action="Check my skills">Confirm what your projects show, or start with the first skill below.</Note>}
        <SkillBoard role={role} />
        <p className="mt-4 text-sm text-muted-foreground">Its main skills count for most of the score. Nobody reaches 100, because the last points come from doing the job.</p>
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="add">
        <h2 id="add" className="text-2xl font-semibold">What to add next</h2>
        <ol className="steps">{role.next.slice(0, 3).map((step) => <li key={step.skill}>
          <strong>{skillLabel(step.skill)}{step.again && " in a second project"}</strong><span>Your score goes from {rounded(role.score)} to {rounded(step.score)}.</span><p>{exercise(step.skill)}</p></li>)}</ol>
        {fresh.length > 0 && <p className="mt-4">After that: {fresh.map(skillLabel).join(", ")}.</p>}
        {repeat.length > 0 && <p className="mt-2 text-muted-foreground">Using {listed(repeat, repeat.length)} in a second project also raises your score.</p>}
        {!role.next.length && <p className="mt-3">You show everything we can check. The rest comes from the job itself.</p>}
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="market">
        <h2 id="market" className="text-2xl font-semibold">What employers ask for now</h2>
        {lately.length && asked.length ? <><p className="mt-2">Counted from {lately.length} real {lately.length === 1 ? "offer" : "offers"} for this role in the last weeks. It changes when the offers do.</p>
          <AskBars asks={asked} of={lately.length} shown={new Set(showsOf(rows).keys())} />
          {surprise.length > 0 && <p className="mt-4">Offers also ask for {listed(surprise.map((a) => a.skill), 4)}, which our description of the role doesn&apos;t name.</p>}</>
          : <p className="mt-2">We have no real offer for this role right now, so the skills above come from our own description of it.</p>}
        {told > 0 && <p className="mt-4"><Link href={`/stories?field=${role.field}`} className={link}>Read what 1337 students say about this kind of work</Link></p>}
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="day"><h2 id="day" className="text-2xl font-semibold">A normal day</h2><p className="mt-3">{role.day}</p></section>
      <section className="rounded-lg border p-5" aria-labelledby="next">
        <h2 id="next" className="text-2xl font-semibold">Roles close to it</h2>
        <ul className="role-list">{role.links.map((near) => <li key={near.id}><div className="min-w-0"><h3><Link href={`/settings/career/${near.id}`}>{near.title}</Link></h3><p>{linkText(near)}</p></div><RoleScore score={near.score} /></li>)}</ul>
      </section>
      <section className="rounded-lg border p-5" aria-labelledby="offers">
        <h2 id="offers" className="text-2xl font-semibold">Offers for this role</h2>
        {!offers ? <p className="mt-3">We could not load the offers. <Link href="/opportunities" className={link}>Open Live offers</Link></p>
          : !offers.length ? <Note title={`No ${choice.preferences.engagement} for it right now`} href="/opportunities" action="See all live offers">We add an offer when the employer publishes one we can check. You can also add one you found.</Note>
          : <ul className="mt-3 grid gap-4">{offers.slice(0, 6).map((match) => <li key={match.job.id}><Link href={`/opportunities/${encodeURIComponent(match.job.id)}`} className={`text-lg ${link}`}>{match.job.title}</Link>
            <p className="text-sm text-muted-foreground">{match.job.isFictional && "Fictional demo · "}{match.job.city ?? "Morocco"} · {fitText(match)}</p></li>)}</ul>}
      </section>
    </div>
  </>;
}
