import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { PageContext } from "@/components/chat/page-context";
import { CompanyLogo } from "@/components/companies/logo";
import { PeopleToAsk } from "@/components/companies/ask-students";
import { DemoMark } from "@/components/ui/marks";
import { People1337 } from "@/components/companies/people";
import { OfferStatus, RefuseOffer } from "@/components/offers/offer-status";
import { AskEmployer } from "@/components/opportunities/ask-employer";
import { ApplyGuide } from "@/components/opportunities/apply-guide";
import { FitBreakdown, FitNumber } from "@/components/opportunities/fit";
import { PracticeCard } from "@/components/opportunities/practice-card";
import { ProofList } from "@/components/opportunities/proof-list";
import { TrackButton, Tracker } from "@/components/profile/tracker";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { PageTabs } from "@/components/shell/page-tabs";
import { BackLink } from "@/components/shell/trail";
import { storyAuthors } from "@/services/stories";
import { collectedStories } from "@/services/collected";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { AppError, type Job } from "@/lib/contracts";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { emailRoute } from "@/lib/apply";
import { experienceText, MAX_FIT, provisional } from "@/lib/fit";
import { aRole, askAbout, roleById, roleOfOffer, titleMeans } from "@/lib/roles";
import "@/components/paths/job-names.css";
import { skillLabel } from "@/lib/skills";
import { listed } from "@/components/paths/role-score";
import { AskAgent } from "@/components/paths/ask-agent";
import { byStudent, SHARED_SOURCE } from "@/lib/offers";
import { formStoriesAt, interviewTopics, noDiploma } from "@/lib/survey";
import { readCareer } from "@/services/career";
import { companyCards } from "@/services/companies";
import { evidence } from "@/services/evidence";
import { identity } from "@/services/identity";
import { sourcePolicies } from "@/services/jobs";
import { matching } from "@/services/matching";
import { mySubmissions } from "@/services/offers";
import { getPreferences } from "@/services/preferences";
import { prepareRole } from "@/services/preparation";
import { careerPaths } from "@/services/paths";
import { improvements, roleProof } from "@/services/ranking";
import { demoAt } from "@/services/demo";
import { companyPeople } from "@/services/questions";
import { requireViewer } from "../../viewer";

/** What the listing says, and what it leaves out, so a gap never looks like a bug on our side. */
function facts(job: Job) {
  const place = [job.city, job.remote === "morocco-only" ? "remote in Morocco" : job.remote === "wider" ? "remote" : null].filter(Boolean).join(", ");
  const known: [string, string | null][] = [
    ["Type", job.engagement === "internship" ? "Internship" : "Job"], ["Field", fieldLabels[job.field]], ["City", place || null],
    ["Experience", job.engagement === "internship" ? "None needed" : job.minYears ? `${job.minYears} ${job.minYears === 1 ? "year" : "years"} or more` : null],
    ["Starts", job.startsOn && day(job.startsOn)], ["Pay", job.monthlyMad ? `${job.monthlyMad.toLocaleString("en-GB")} MAD a month` : null],
    ["Closes", job.expiresOn && day(job.expiresOn)], [byStudent(job.sourceId) ? "Added" : "Posted", day(job.postedOn)],
  ];
  return { known: known.filter((f): f is [string, string] => !!f[1]), unknown: known.filter((f) => !f[1]).map(([name]) => ({ Starts: "start date", Closes: "closing date" })[name] ?? name.toLowerCase()) };
}

const offerMessages: Record<string, string> = {
  saved: "Saved. It is in your applications, and only you see it.",
  sent: "Sent to a reviewer. You can already track it and prepare for it.",
  published: "Published in Live offers.",
  known: "We already have this offer, so we added it to your applications instead of making a copy.",
};

export default async function RolePage({ params, searchParams }: { params: Promise<{ jobId: string }>; searchParams: Promise<{ back?: string; offer?: string }> }) {
  const viewer = await requireViewer(); const { jobId } = await params;
  const { back, offer } = await searchParams;
  const backHref = back === "/agent" || (back?.startsWith("/opportunities?") && !back.includes("\\")) ? back : "/opportunities";
  let match;
  try { match = await matching.explainMatch(viewer, jobId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const { job } = match;
  const [rows, projects, policies, [company], { stories: published, practice, unavailable }, career, choice, submissions, realPeople, demo] = await Promise.all([evidence.listEvidence(viewer), identity.listProjects(viewer),
    sourcePolicies(viewer), companyCards(viewer, [job.companyId]), prepareRole(viewer, match), readCareer(viewer), getPreferences(viewer), mySubmissions(viewer), job.isFictional ? [] : companyPeople(viewer, job.companyId).catch(() => []), job.isFictional ? demoAt(viewer, job.companyId) : null]);
  const collected = await collectedStories(viewer, job.companyId).catch(() => []);
  const stories = [...published, ...(demo?.stories ?? [])], people = demo?.people ?? realPeople;
  const mine = submissions.get(jobId), path = roleById(choice.pathId);
  const entry = career.applications.find((a) => a.jobId === jobId);
  const source = policies.find((p) => p.id === job.sourceId)?.attribution ?? job.sourceId;
  const proof = roleProof(job, rows, projects);
  const named = [...proof.skills, ...proof.tasks];
  const { known, unknown } = facts(job);
  const role = roleOfOffer(job);
  const compared = Object.values(match.parts).filter((part) => part !== null).length;
  const gains = improvements(match, { path: careerPaths.find((p) => p.id === choice.pathId) ?? null, evidence: rows, preferences: choice.preferences, years: match.experience?.have });
  const confirmed = new Set(rows.filter((r) => r.status === "confirmed").map((r) => r.skill));
  const capped = !!match.experience && match.experience.limit < MAX_FIT && match.fit >= match.experience.limit;
  const further = role?.further.filter((skill) => !confirmed.has(skill)) ?? [];
  const means = titleMeans(job.title);
  const companyHref = `/companies/${encodeURIComponent(job.companyId)}`;
  const link = "text-primary underline underline-offset-4", email = emailRoute(job.applyUrl), told = job.isFictional ? 0 : formStoriesAt(job.companyId).length;
  const authors = new Map([...await storyAuthors(viewer, published.map((s) => s.id)), ...(demo?.authors ?? [])]);

  const fit = <>
    <section className="rounded-lg border p-5" aria-labelledby="fit">
      <div className="fit-head"><FitNumber match={match} size="lg" /><div className="min-w-0"><h2 id="fit" className="text-2xl font-semibold">How you fit</h2>
        {proof.skills.length > 0 && <p className="mt-1">You show {proof.skills.filter((p) => p.projects).length} of the {proof.skills.length} skills it requires.</p>}
        <p className="mt-1 text-sm text-muted-foreground">It is not your chance of being hired.</p></div></div>
      {match.experience && <p className="mt-4 font-medium">{experienceText(match)}</p>}
      {provisional(match) && <Note title="This score is provisional" href="/roadmap" action="Choose a career path">It only compares your skills with the listing. Your career path counts for almost a third of the score.</Note>}
      {gains.length > 0 && <><h3 className="mt-5 font-semibold">What would raise it most</h3>
        <ol className="steps">{gains.slice(0, 3).map((step) => <li key={step.skill}><strong>{skillLabel(step.skill)}</strong><span>From {Math.round(match.fit)}% to {Math.round(step.fit)}%.</span></li>)}</ol>
        {career.plan[0] && <p className="mt-4 text-sm text-muted-foreground">For all your offers together, start with {skillLabel(career.plan[0].skill)}. <Link href="/roadmap#next" className={link}>See the plan</Link></p>}</>}
      {capped && <p className="mt-3">Skills alone can&apos;t raise this score above {match.experience!.limit}, because of the experience it asks for. Internships and jobs you add in <Link href="/settings/experiences" className={link}>My experiences</Link> count.</p>}
      {!gains.length && !capped && further.length > 0 && <p className="mt-3">{match.insufficientDetail ? "The listing names no skill" : "You show every skill the listing names"}. In this kind of role, {listed(further)} would also help you.</p>}
      <details className="more"><summary>What makes this score</summary>
        {compared < 4 && <p>We could compare {compared} of 4 parts. The others are dashed.</p>}
        <FitBreakdown match={match} />
        <p className="mt-2 text-sm text-muted-foreground">It stops at {MAX_FIT}%, because no listing says everything the work needs.</p></details>
    </section>
    <section className="rounded-lg border p-5">
      <h2 className="text-2xl font-semibold">Employer asks</h2>
      {proof.skills.length > 0 && <><h3 className="mt-4 font-semibold">Required skills</h3><ProofList items={proof.skills} /></>}
      {job.preferredSkills.length > 0 && <><h3 className="mt-6 font-semibold">Nice to have, not in your score</h3><p className="mt-1">{job.preferredSkills.map(skillLabel).join(", ")}</p></>}
      {proof.tasks.length > 0 && <><h3 className="mt-6 font-semibold">{proof.skills.length ? "What you would work on" : "Work it describes"}</h3><ProofList items={proof.tasks} /></>}
      {!proof.skills.length && <Note title={named.length || job.preferredSkills.length ? "This employer names no required skill" : "This employer names no skill we know"}>Read the full offer before you apply.</Note>}
      {!rows.some((r) => r.status === "confirmed") && <Note title="Nothing is compared yet" href="/settings/projects" action="Check my skills">Confirm the skills your projects show, and this page tells you which ones this role asks for.</Note>}
      <details className="more"><summary>About this listing</summary>
        {unknown.length > 0 && <p>It doesn&apos;t give: {unknown.join(", ")}.</p>}
        {job.educationText && <><p>Study level in the listing: “{job.educationText}”. It changes neither your score nor the order of your offers. {noDiploma}</p><AskEmployer title={job.title} /></>}
        <p className="text-sm text-muted-foreground">Source: {source}. Last checked {day(job.lastCheckedAt)}.</p></details>
    </section>
  </>;
  const tracking = <><p className="mb-3 text-muted-foreground">{entry ? <>Saved in your <Link href="/applications" className="underline underline-offset-4">Applications</Link>. Only you see it.</> : "Set the status yourself. Only you see it, and we remind you to follow up."}</p>
    <Tracker key={jobId} jobId={jobId} entry={entry} /></>;
  const apply = job.isFictional ? <section id="application" className="rounded-lg border p-5"><h2 className="mb-2 text-2xl font-semibold">Your application</h2>{tracking}</section> : <ol className="do-steps" id="apply">
    <li><b aria-hidden="true">1</b><div><h2>Tailor your CV</h2><p className="mb-4 text-muted-foreground">Your own lines, with what this offer asks for first.</p>
      <Button asChild className="h-11 px-5"><Link href={`/cv?for=${encodeURIComponent(jobId)}`}>Tailor my CV to it</Link></Button></div></li>
    <li><b aria-hidden="true">2</b><div><h2>{email ? "Apply by email" : "Apply on its site"}</h2>
      {email ? <ApplyGuide educationText={job.educationText} to={email.address} subject={email.subject} title={job.title} company={company?.name ?? null} internship={job.engagement === "internship"}
        proof={[...proof.skills, ...proof.tasks].flatMap((p) => p.projects ? [{ skills: skillLabel(p.skill), projects: p.projects.slice(0, 2).join(", ") }] : []).slice(0, 4)} />
        : <><p className="mb-4 text-muted-foreground">Then write to someone who works there. A message is ready for you.</p>
          <div className="flex flex-wrap gap-3"><Button asChild className="h-11 px-5"><a href={job.applyUrl} rel="noreferrer" target="_blank" data-use="apply">Open original offer <ExternalLink size={16} aria-hidden="true" /></a></Button>
            <Button asChild variant="outline" className="h-11 px-5"><Link href={`${companyHref}#write`}>Write to {company?.name ?? "the company"}</Link></Button></div></>}</div></li>
    <li id="application"><b aria-hidden="true">3</b><div><h2>Track it</h2>{tracking}</div></li>
  </ol>;
  const prepare = <>
    <section id="practice" className="rounded-lg border p-5">
      <h2 className="text-2xl font-semibold">Practise for this role</h2>
      <p className="mt-2">{interviewTopics} <Link href="/stories#form" className={link}>Read their stories</Link></p>
      <PracticeCard jobId={jobId} approvedIds={stories.map((s) => s.id)}>
        <p>{practice.action}</p><p className="text-muted-foreground">{practice.why}</p>
        {practice.communityTip && <p>Others encountered “{practice.communityTip.theme}”. Treat this as an example, not a requirement.</p>}
        {practice.sources.filter((s) => s.kind === "story").map((s) => <a key={s.id} className={`w-fit ${link}`} href={`#story-${encodeURIComponent(s.id)}`}>Read the approved story</a>)}
      </PracticeCard>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
        <Link href="/roadmap#coding-tests" className={`inline-flex min-h-11 items-center ${link}`}>Train for the coding test</Link>
        <AskAgent className="min-h-11 underline underline-offset-4" question={role ? askAbout(role.title) : "What should I do next?"}>Ask the agent</AskAgent></div>
      {role && <p className="mt-2 text-muted-foreground">This is {aRole(role.title)} role. {role.about} <Link href={`/roadmap/${role.id}`} className={link}>See how close you are to it</Link></p>}
    </section>
    <OthersEncountered companyId={job.companyId} stories={unavailable ? null : stories} collected={collected} authors={authors} isFictional={job.isFictional} />
  </>;
  const about = company && <>
    {!job.isFictional && <section className="boxed rounded-lg border p-5">
      <h2 className="flex items-center gap-3 text-2xl font-semibold"><CompanyLogo name={company.name} logo={company.logo} size="sm" />{company.name}</h2>
      <p className="mt-3">{company.about ?? "We only know this company's name so far."}</p>
      {(company.sector || company.cities.length > 0) && <p className="mt-2 text-muted-foreground">{[company.sector, company.cities.join(", ")].filter(Boolean).join(", ")}</p>}
      <Link href={companyHref} className={`mt-3 inline-block min-h-6 ${link}`}>Open its page</Link>
    </section>}
    <People1337 company={company.name} isFictional={job.isFictional} placements={[match.placement]} stories={stories.length + told} href="#stories" writeHref={`${companyHref}#write`} tellHref={`/stories/new?company=${encodeURIComponent(job.companyId)}`} linkedin={company.linkedin} role={path && { title: path.title, names: path.names }} />
    {(!job.isFictional || demo) && <section className="rounded-lg border p-5" aria-labelledby="ask">
      <h2 id="ask" className="text-xl font-semibold">Ask a student who worked here {demo && <DemoMark />}</h2>
      {people.length > 0 && <PeopleToAsk people={people} company={company.name} />}
      <Link href={`${companyHref}#questions`} className={`mt-2 inline-flex min-h-11 items-center ${link}`}>{people.length ? "Or read" : "Read"} {demo ? "the questions" : "and ask questions"} on its page</Link>
    </section>}
  </>;

  return <>
    <BackLink href={backHref} label={backHref === "/agent" ? "Career agent" : "Live offers"} />
    <PageContext selected={{ kind: "job", id: jobId }} visibleJobIds={[]} label={`${job.title}${company ? ` at ${company.name}` : ""}`} />
    {company && <p className="mt-3 flex items-center gap-3"><CompanyLogo name={company.name} logo={company.logo} /><Link href={companyHref} className={`inline-block min-h-6 ${link}`}>{company.name}</Link></p>}
    <PageHeader title={job.title}>{job.isFictional ? <><DemoMark />This offer and its company are made up. There is nothing to apply to.</> : undefined}</PageHeader>
    {means.name && <p className="title-means"><b>In plain words: {means.roles.map((one) => one.title).join(" + ")}.</b> {means.name.says} <Link href={`/roadmap?name=${means.name.id}#names`} className={link}>See what to learn for it</Link></p>}
    {offer && Object.hasOwn(offerMessages, offer) && <p role="status" className="mb-4">{offerMessages[offer]}</p>}
    {mine && <div className="mb-6"><OfferStatus jobId={jobId} submission={mine} /></div>}
    <dl className="role-facts">{known.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    {!job.isFictional && <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><Button asChild className="h-11 px-5"><a href="#apply">Apply in 3 steps</a></Button><TrackButton jobId={jobId} tracked={!!entry} /></div>}
    {/* The same four parts on every offer, in the order they are needed (UX-77). */}
    <PageTabs label="This offer" tabs={[
      { id: "you", title: "Your fit", body: fit },
      { id: "steps", title: job.isFictional ? "Track it" : "Apply", body: apply },
      { id: "prepare", title: "Prepare", body: prepare },
      ...(about ? [{ id: "company", title: "Company", body: about }] : []),
    ]} />
    {viewer.isReviewer && job.sourceId === SHARED_SOURCE && <details className="mt-6 rounded-lg border p-5"><summary className="w-fit cursor-pointer py-2 underline">Reviewer: take this offer down</summary>
      <p className="py-2">It leaves Live offers at once and goes back to the private list of the student who added it.</p>
      <RefuseOffer jobId={jobId} label="Take it down" /></details>}
  </>;
}
