import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, ExternalLink, Globe, MapPin, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { AppError, Field } from "@/lib/contracts";
import { PageContext } from "@/components/chat/page-context";
import { PageHeader } from "@/components/shell/page-header";
import { Note } from "@/components/shell/note";
import { PageTabs } from "@/components/shell/page-tabs";
import { Button } from "@/components/ui/button";
import { listMyExperiences } from "@/services/experiences";
import { BackLink } from "@/components/shell/trail";
import { FitNumber } from "@/components/opportunities/fit";
import { AskBars } from "@/components/companies/asks";
import { AskStudents } from "@/components/companies/ask-students";
import { DemoMark } from "@/components/ui/marks";
import { CompanyLogo } from "@/components/companies/logo";
import { People1337 } from "@/components/companies/people";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { day } from "@/lib/day";
import { emailRoute } from "@/lib/apply";
import { asks, isBroad, rolesAsked } from "@/lib/market";
import { formStoriesAt } from "@/lib/survey";
import { community, hiredSkills, secondHandStories, workHistory } from "@/services/community";
import { evidence } from "@/services/evidence";
import { recentOffers } from "@/services/market";
import { showsOf } from "@/services/roles";
import { companyCards, myCompanies } from "@/services/companies";
import { liveOffers } from "@/services/jobs";
import { companyPlacements, matching } from "@/services/matching";
import { storyAuthors } from "@/services/stories";
import { MessageMaker } from "@/components/cv/message-maker";
import "@/components/cv/cv.css";
import { readCv } from "@/lib/cv";
import { proofFor } from "@/lib/messages";
import { closedProfile } from "@/lib/public-profile";
import { roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { myCv, proofOf } from "@/services/cv";
import { collectedStories } from "@/services/collected";
import { demoAt } from "@/services/demo";
import { identity } from "@/services/identity";
import { getPreferences } from "@/services/preferences";
import { companyPeople, companyQuestions, missedSkills } from "@/services/questions";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Company" };

// Y5. Facts and approved stories, never a rating (PROD-11). Four parts, always in the same order: what it is, its offers, writing to it, its stories (UX-77).
export default async function CompanyPage({ params, searchParams }: { params: Promise<{ companyId: string }>; searchParams: Promise<{ known?: string }> }) {
  const viewer = await requireViewer();
  const { companyId } = await params;
  const { known } = await searchParams;
  let company;
  try { company = await community.getCompany(viewer, companyId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const demo = company.isFictional ? await demoAt(viewer, company.id) : null;
  const collected = await collectedStories(viewer, company.id).catch(() => []);
  const [published, placements, openings, offers, [facts], mine, lately, rows, cv, projects, choice, profile, hired, told, missed, people, board, history] = await Promise.all([
    Promise.all([community.getExperiences(viewer, company.id), secondHandStories(viewer, company.id)]).then((all) => all.flat()).catch(() => null),
    companyPlacements(viewer, company, Field.options),
    matching.findOpenings(viewer),
    company.isFictional ? [] : liveOffers(viewer),
    companyCards(viewer, [company.id]), myCompanies(viewer), company.isFictional ? [] : recentOffers(viewer, company.id), evidence.listEvidence(viewer),
    myCv(viewer).catch(() => null), identity.listProjects(viewer), getPreferences(viewer), myPublicProfile(viewer).catch(() => closedProfile),
    company.isFictional ? demo?.hired ?? [] : hiredSkills(viewer, company.id).catch(() => []), listMyExperiences(viewer).catch(() => []),
    company.isFictional ? demo?.missed ?? [] : missedSkills(viewer, company.id).catch(() => []), company.isFictional ? demo?.people ?? null : companyPeople(viewer, company.id).catch(() => null),
    company.isFictional ? demo?.board ?? null : companyQuestions(viewer, company.id).catch(() => null),
    company.isFictional ? demo?.history ?? null : workHistory(viewer, company.id).catch(() => null),
  ]);
  const me = readCv(cv?.body ?? "").contact, path = roleById(choice.pathId), ownStories = told.filter((e) => e.companyId === company.id && e.story.label);
  const stories = published && [...published, ...(demo?.stories ?? [])], authors = new Map([...await storyAuthors(viewer, (published ?? []).map((s) => s.id)), ...(demo?.authors ?? [])]);
  const own = mine.find((c) => c.id === company.id && c.status !== "published");
  const roles = openings.filter((m) => m.job.companyId === company.id);
  // Someone aiming at this company sees everything it has open, also outside their own preferences.
  const more = offers.filter((job) => job.companyId === company.id && !roles.some((m) => m.job.id === job.id));
  const link = "text-primary underline underline-offset-4", shown = new Set(showsOf(rows).keys()), kinds = rolesAsked(lately), wanted = asks(lately);
  const known_ = facts ? ([["Sector", facts.sector], ["Hires in", [facts.hires.includes("morocco") && (facts.cities.join(", ") || "In Morocco"), facts.hires.includes("remote") && "Remotely", facts.hires.includes("abroad") && `Only in other countries${facts.country ? `: ${facts.country}` : ""}`].filter(Boolean).join(", ") || facts.cities.join(", ") || null]] as const) : [];
  const open = roles.length + more.length, storyCount = (stories?.length ?? 0) + (company.isFictional ? 0 : formStoriesAt(company.id).length), tell = `/stories/new?company=${encodeURIComponent(company.id)}`;

  const overview = <>
    {lately.length > 0 && <section className="rounded-lg border p-5" aria-labelledby="lately">
      <h2 id="lately" className="text-2xl font-semibold">What it asks for</h2>
      <p className="mt-1 text-muted-foreground">{isBroad(lately) ? "It hires for many kinds of work. Prepare for the kind you want." : `From ${lately.length === 1 ? "one offer" : `its ${lately.length} offers`} of the last weeks.`}</p>
      {kinds.length > 0 && <div className="kinds">{kinds.slice(0, 4).map(({ role, offers: n }) => <Link key={role.id} href={`/roadmap/${role.id}`}>{role.title}<b>{n}</b></Link>)}</div>}
      {wanted.length > 0 ? <AskBars asks={wanted} of={lately.length} shown={shown} max={5} /> : <p className="mt-3 text-muted-foreground">Its offers name no skill we know.</p>}
    </section>}
    <People1337 history={history} hired={hired.map((skill) => ({ skill, mine: shown.has(skill) }))} missed={missed.map((skill) => ({ skill, mine: shown.has(skill) }))} company={company.name} isFictional={company.isFictional} placements={placements} stories={storyCount} href="#stories" tellHref={tell} linkedin={facts?.linkedin} role={path && { title: path.title, names: path.names }} />
    {facts?.checkedOn && <p className="text-sm text-muted-foreground">Facts from public sources, mostly its own site, checked {day(facts.checkedOn)}. GetHired has no partnership with it.</p>}
  </>;
  const openings_ = <section id="offers" className="rounded-lg border p-5">
    <h2 className="text-2xl font-semibold">{company.isFictional ? "Openings for you" : "Live offers"}</h2>
    {!roles.length && (more.length
      ? <Note title="Its offers are outside your preferences" href="/settings/career" action="Change my career preferences">They are the other type of work, internship or job. You can still open them below.</Note>
      : <Note title="No live offer right now" href={facts?.careersUrl ? undefined : "/opportunities"} action="See the live offers">{facts?.careersUrl ? "Its own careers page may have newer ones. You can also write to it without an offer." : "We add an offer when the employer publishes one we can check."}</Note>)}
    <ul className="mt-3 grid gap-5">
      {roles.map((m) => (
        <li key={m.job.id} className="flex items-center gap-4"><FitNumber match={m} size="sm" /><div className="min-w-0">
          <Link href={`/opportunities/${encodeURIComponent(m.job.id)}`} className="inline-block min-h-6 text-lg text-primary underline underline-offset-4">{m.job.title}</Link>
          <p className="text-sm text-muted-foreground">{m.job.engagement === "internship" ? "Internship" : "Job"}, {m.job.city ?? "Morocco, city not given"}, posted {day(m.job.postedOn)}</p></div>
        </li>
      ))}
    </ul>
    {more.length > 0 && <details className="more"><summary>{more.length} {more.length === 1 ? "offer" : "offers"} outside your preferences</summary><ul className="offer-rows">{more.map((job) => (
      <li key={job.id}><a href={job.applyUrl} target="_blank" rel="noreferrer">{job.title}</a>
        <p className="tags"><span>{job.engagement === "internship" ? "Internship" : "Job"}</span><span>{job.city ?? "Morocco"}</span>{emailRoute(job.applyUrl) && <span>By email</span>}</p><small>{day(job.postedOn)}</small></li>))}</ul></details>}
  </section>;
  const write = <ol className="do-steps" id="write">
    <li><b aria-hidden="true">1</b><div><h2>Choose and send a message</h2>
      <p className="mb-4 text-muted-foreground">Built from your confirmed projects{lately.length ? " and what it asks for" : ""}. You send it yourself, with or without an open offer.</p>
      <MessageMaker to={facts?.applyEmail ?? ""} offers={[...roles.map((m) => m.job), ...more].slice(0, 12).map((job) => job.title)} written={[...roles.map((m) => m.job), ...more].map(({ title, educationText }) => ({ title, educationText }))} facts={{ company: company.name, internship: choice.preferences.engagement === "internship", role: path?.title ?? null,
        proof: proofFor(proofOf(rows, projects), wanted.map((a) => a.skill)), asks: wanted.map((a) => skillLabel(a.skill)), name: me.name, phone: me.phone, links: [...new Set([...me.links, ...[profile.linkedin, profile.website].filter((link) => link !== null)])] }} /></div></li>
    <li><b aria-hidden="true">2</b><div><h2>Attach the right CV</h2>
      <p className="mb-4 text-muted-foreground">The same CV, with what {company.name} looks for first.</p>
      <Button asChild className="h-11 px-5"><Link href={`/cv?company=${encodeURIComponent(company.id)}`}>Tailor my CV for {company.name}</Link></Button></div></li>
  </ol>;
  const read = <>
    {ownStories.length > 0 && <section className="rounded-lg border p-5"><h2 className="text-xl font-semibold">Yours</h2>
      <ul className="mt-2 divide-y">{ownStories.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 py-2"><span className="text-muted-foreground">{e.story.label}</span><Link href={`/stories/${e.id}`} className={`inline-flex min-h-11 items-center ${link}`}>Read or change it</Link></li>)}</ul></section>}
    <OthersEncountered companyId={company.id} stories={stories} collected={collected} authors={authors} isFictional={company.isFictional} />
    <Button asChild variant="outline" className="h-11 w-fit px-5"><Link href={tell}>Tell a story about {company.name}</Link></Button>
  </>;
  return (
    <>
      <BackLink href="/companies" label="Companies" />
      <PageContext selected={{ kind: "company", id: company.id }} visibleJobIds={roles.slice(0, 50).map((m) => m.job.id)} label={company.name} />
      <div className="boxed company-head">{!company.isFictional && <CompanyLogo name={company.name} logo={facts?.logo} />}<div className="min-w-0">
        <PageHeader title={company.name}>{company.isFictional ? <><DemoMark />{facts?.about} This company, its offers and its students are made up.</> : facts?.about ?? "We only know this company's name so far."}</PageHeader></div></div>
      {known && <p role="status" className="mb-4">We already have this company, so we opened its page instead of making a copy.</p>}
      {own && <Note title={own.status === "waiting" ? "Waiting for a reviewer" : "Not shared"}>{own.reason ? `The reviewer's reason: ${own.reason}. ` : ""}You added this company. Only you see it for now.</Note>}
      {!company.isFictional && !facts?.checkedOn && !own && <p className="mb-6"><Link href={`/companies/new?name=${encodeURIComponent(company.name)}`} className={link}>Tell us more about it</Link></p>}
      {facts?.checkedOn && <dl className="role-facts" aria-label="Facts">{known_.map(([name, value]) => value && <div key={name}><dt>{name === "Sector" ? <Briefcase size={15} aria-hidden="true" /> : <MapPin size={15} aria-hidden="true" />}{name}</dt><dd>{value}</dd></div>)}
        {facts.website && <div><dt><Globe size={15} aria-hidden="true" />Website</dt><dd className="break-words"><a href={facts.website} target="_blank" rel="noreferrer" className={`inline-block min-h-6 ${link}`}>{new URL(facts.website).hostname.replace(/^www\./, "")}</a></dd></div>}
        {facts.linkedin && <div><dt><Users size={15} aria-hidden="true" />LinkedIn</dt><dd><a href={facts.linkedin} target="_blank" rel="noreferrer" className={`inline-block min-h-6 ${link}`}>See its page</a></dd></div>}
        <div><dt><ExternalLink size={15} aria-hidden="true" />Careers page</dt><dd>{facts.careersUrl ? <a href={facts.careersUrl} target="_blank" rel="noreferrer" className={link}>See all its openings</a> : "None found on its site"}</dd></div></dl>}
      {!company.isFictional && <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild className="h-11 px-5">{open ? <a href="#offers">See {open === 1 ? "its offer" : `its ${open} offers`}</a> : <a href="#write">Write to {company.name}</a>}</Button>
        <Button asChild variant="outline" className="h-11 px-5"><Link href={tell}>Tell a story</Link></Button></div>}
      <PageTabs label={`About ${company.name}`} tabs={[
        { id: "overview", title: "Overview", body: overview },
        { id: "openings", title: "Offers", count: open, body: openings_ },
        ...(company.isFictional ? [] : [{ id: "contact", title: "Contact", body: write }]),
        { id: "told", title: "Stories", count: storyCount + collected.length, body: read },
        ...(company.isFictional && !demo ? [] : [{ id: "ask", title: "Ask students", count: board?.questions.length || undefined, body: <AskStudents companyId={company.id} company={company.name} people={people} board={board} demo={company.isFictional} wasHere={told.some((e) => e.companyId === company.id && e.toldBy === "me")} /> }]),
      ]} />
    </>
  );
}
