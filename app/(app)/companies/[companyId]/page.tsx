import type { Metadata } from "next";
import { FilterForm } from "@/components/shell/filter-form";
import Link from "next/link";
import { Briefcase, ExternalLink, Globe, MapPin, Send } from "lucide-react";
import { notFound } from "next/navigation";
import { AppError, Field } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { PageContext } from "@/components/chat/page-context";
import { PageHeader } from "@/components/shell/page-header";
import { Note } from "@/components/shell/note";
import { BackLink } from "@/components/shell/trail";
import { FitNumber } from "@/components/opportunities/fit";
import { AskBars } from "@/components/companies/asks";
import { CompanyLogo } from "@/components/companies/logo";
import { KnowSomeone } from "@/components/companies/know-someone";
import { People1337 } from "@/components/companies/people";
import { ApplyGuide } from "@/components/opportunities/apply-guide";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { day } from "@/lib/day";
import { emailRoute } from "@/lib/apply";
import { asks, isBroad, rolesAsked } from "@/lib/market";
import { formStoriesAt } from "@/lib/survey";
import { community, hiredSkills, secondHandStories } from "@/services/community";
import { evidence } from "@/services/evidence";
import { recentOffers } from "@/services/market";
import { myNote } from "@/services/notes";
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
import { identity } from "@/services/identity";
import { getPreferences } from "@/services/preferences";
import { myPublicProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Company" };

// Y5. Facts and approved stories, never a rating (PROD-11).
export default async function CompanyPage({ params, searchParams }: { params: Promise<{ companyId: string }>; searchParams: Promise<{ field?: string | string[]; known?: string }> }) {
  const viewer = await requireViewer();
  const { companyId } = await params;
  const { field: wanted, known } = await searchParams;
  const field = Field.safeParse(wanted).data;
  let company;
  try { company = await community.getCompany(viewer, companyId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const [stories, placements, openings, offers, [facts], mine, lately, rows, note, cv, projects, choice, profile, hired] = await Promise.all([
    Promise.all([community.getExperiences(viewer, company.id, field), secondHandStories(viewer, company.id, field)]).then((all) => all.flat()).catch(() => null),
    companyPlacements(viewer, company, field ? [field] : Field.options),
    matching.findOpenings(viewer),
    company.isFictional ? [] : liveOffers(viewer),
    companyCards(viewer, [company.id]), myCompanies(viewer), company.isFictional ? [] : recentOffers(viewer, company.id), evidence.listEvidence(viewer),
    myNote(viewer, company.id).catch(() => undefined), // undefined = it did not load, so the page never offers to write over it
    myCv(viewer).catch(() => null), identity.listProjects(viewer), getPreferences(viewer), myPublicProfile(viewer).catch(() => closedProfile),
    company.isFictional ? [] : hiredSkills(viewer, company.id).catch(() => []),
  ]);
  const me = readCv(cv?.body ?? "").contact;
  const authors = await storyAuthors(viewer, (stories ?? []).map((s) => s.id));
  const own = mine.find((c) => c.id === company.id && c.status !== "published");
  const roles = openings.filter((m) => m.job.companyId === company.id && (!field || m.job.field === field));
  // Someone aiming at this company sees everything it has open, also outside their own preferences.
  const more = offers.filter((job) => job.companyId === company.id && (!field || job.field === field) && !roles.some((m) => m.job.id === job.id));
  const link = "text-primary underline underline-offset-4", shown = new Set(showsOf(rows).keys()), kinds = rolesAsked(lately), wanted_ = asks(lately);
  const known_ = facts ? ([["Sector", facts.sector], ["Hires in", [facts.hires.includes("morocco") && (facts.cities.join(", ") || "In Morocco"), facts.hires.includes("remote") && "Remotely", facts.hires.includes("abroad") && `Only in other countries${facts.country ? `: ${facts.country}` : ""}`].filter(Boolean).join(" · ") || facts.cities.join(", ") || null]] as const) : [];
  return (
    <>
      <BackLink href="/companies" label="Companies" />
      <PageContext selected={{ kind: "company", id: company.id }} visibleJobIds={roles.slice(0, 50).map((m) => m.job.id)} label={company.name} />
      <div className="boxed company-head">{!company.isFictional && <CompanyLogo name={company.name} logo={facts?.logo} />}<div className="min-w-0">
        <PageHeader title={company.name}>{company.isFictional ? "Fictional demo company." : facts?.about ?? "We only know this company's name so far."}</PageHeader></div></div>
      {known && <p role="status" className="mb-4">We already have this company, so we opened its page instead of making a copy.</p>}
      {own && <Note title={own.status === "waiting" ? "Waiting for a reviewer" : "Not shared"}>{own.reason ? `The reviewer's reason: ${own.reason}. ` : ""}You added this company. Only you see it for now.</Note>}
      {!company.isFictional && !facts?.checkedOn && !own && <p className="mb-6"><Link href={`/companies/new?name=${encodeURIComponent(company.name)}`} className={link}>Tell us more about it</Link></p>}
      {facts?.checkedOn && <section aria-label="Facts" className="mb-6">
        <dl className="role-facts">{known_.map(([name, value]) => value && <div key={name}><dt>{name === "Sector" ? <Briefcase size={15} aria-hidden="true" /> : <MapPin size={15} aria-hidden="true" />}{name}</dt><dd>{value}</dd></div>)}
          {facts.website && <div><dt><Globe size={15} aria-hidden="true" />Website</dt><dd className="break-words"><a href={facts.website} target="_blank" rel="noreferrer" className={`inline-block min-h-6 ${link}`}>{new URL(facts.website).hostname.replace(/^www\./, "")}</a></dd></div>}
          <div><dt><ExternalLink size={15} aria-hidden="true" />Careers page</dt><dd>{facts.careersUrl ? <a href={facts.careersUrl} target="_blank" rel="noreferrer" className={link}>See all its openings</a> : "None found on its site"}</dd></div></dl>
        <p className="mt-3 text-sm text-muted-foreground">From public sources, mostly its own site, checked {day(facts.checkedOn)}. GetHired has no partnership with it.</p>
      </section>}
      <div className="mb-6 grid gap-6">
        <People1337 hired={hired.map((skill) => ({ skill, mine: shown.has(skill) }))} company={company.name} isFictional={company.isFictional} placements={placements} stories={(stories?.length ?? 0) + (company.isFictional ? 0 : formStoriesAt(company.id).length)} href="#stories" />
        {note !== undefined && <KnowSomeone companyId={company.id} company={company.name} note={note} asked={wanted_.map((a) => a.skill)} thisYear={new Date().getFullYear()} />}
        {!company.isFictional && <section id="write" aria-labelledby="write-title" className="scroll-mt-5 rounded-lg border p-5">
          <h2 id="write-title" className="flex items-center gap-3 text-2xl font-semibold"><Send size={22} className="shrink-0 text-saffron" aria-hidden="true" />Write to {company.name}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Built from your confirmed projects{lately.length ? " and what it asks for lately" : ""}. You send it yourself. <Link href={`/cv?company=${encodeURIComponent(company.id)}`} className={link}>Tailor my CV for {company.name}</Link></p>
          <MessageMaker to={facts?.applyEmail ?? ""} offers={[...roles.map((m) => m.job), ...more].slice(0, 12).map((job) => job.title)} facts={{ company: company.name, internship: choice.preferences.engagement === "internship", role: roleById(choice.pathId)?.title ?? null,
            proof: proofFor(proofOf(rows, projects), wanted_.map((a) => a.skill)), asks: wanted_.map((a) => skillLabel(a.skill)), name: me.name, phone: me.phone, links: [...new Set([...me.links, ...[profile.linkedin, profile.website].filter((link) => link !== null)])] }} />
        </section>}
        {lately.length > 0 && <section className="rounded-lg border p-5" aria-labelledby="lately">
          <h2 id="lately" className="text-2xl font-semibold">What it asks for lately</h2>
          <p className="mt-2">{isBroad(lately) ? `It hires for many kinds of work, so there is no single stack to learn. Prepare for the kind you want.` : `Counted from ${lately.length === 1 ? "one offer" : `its ${lately.length} offers`} of the last weeks, so it changes when they do.`}</p>
          {kinds.length > 0 && <div className="kinds">{kinds.slice(0, 4).map(({ role, offers: n }) => <Link key={role.id} href={`/roadmap/${role.id}`}>{role.title}<b>{n}</b></Link>)}</div>}
          {wanted_.length > 0 ? <AskBars asks={wanted_} of={lately.length} shown={shown} max={5} /> : <p className="mt-3 text-muted-foreground">Its offers name no skill we know.</p>}
        </section>}
      </div>
      <FilterForm action={`/companies/${encodeURIComponent(company.id)}`} values={{ field: field ?? "" }} className="mb-6 flex flex-wrap items-end gap-4">
        <label>Field
          <select name="field" defaultValue={field ?? ""} className="ml-2 rounded border bg-background p-2">
            <option value="">All fields</option>
            {Field.options.map((f) => <option key={f} value={f}>{fieldLabels[f]}</option>)}
          </select>
        </label>
      </FilterForm>
      <div className="grid gap-6">
        <section className="rounded-lg border p-5">
          <h2 className="text-2xl font-semibold">{company.isFictional ? "Openings for you" : "Live offers"}</h2>
          {!roles.length && (more.length
            ? <Note title="Its offers are outside your preferences" href="/settings/career" action="Change my career preferences">They are the other type of work, internship or job. You can still open them below.</Note>
            : <Note title={`No live offer${field ? " in this field" : ""} right now`} href={facts?.careersUrl ? undefined : "/opportunities"} action="See the live offers">{facts?.careersUrl ? "Its own careers page, linked above, may have newer ones." : "We add an offer when the employer publishes one we can check."}</Note>)}
          <ul className="mt-3 grid gap-5">
            {roles.map((m) => (
              <li key={m.job.id} className="flex items-center gap-4"><FitNumber match={m} size="sm" /><div className="min-w-0">
                <Link href={`/opportunities/${encodeURIComponent(m.job.id)}`} className="inline-block min-h-6 text-lg text-primary underline underline-offset-4">{m.job.title}</Link>
                <p className="text-sm text-muted-foreground">{m.job.engagement === "internship" ? "Internship" : "Job"} · {m.job.city ?? "Morocco, city not given"} · posted {day(m.job.postedOn)}</p></div>
              </li>
            ))}
          </ul>
          {more.length > 0 && <details className="more"><summary>{more.length} {more.length === 1 ? "offer" : "offers"} outside your preferences</summary><ul className="offer-rows">{more.map((job) => (
            <li key={job.id}><a href={job.applyUrl} target="_blank" rel="noreferrer">{job.title}</a>
              <p className="tags"><span>{job.engagement === "internship" ? "Internship" : "Job"}</span><span>{job.city ?? "Morocco"}</span>{emailRoute(job.applyUrl) && <span>By email</span>}</p><small>{day(job.postedOn)}</small></li>))}</ul></details>}
        </section>
        {facts?.applyEmail && <ApplyGuide to={facts.applyEmail} subject="" title={null} company={company.name} internship tracked={false} proof={[]} />}
        <OthersEncountered companyId={company.id} stories={stories} authors={authors} isFictional={company.isFictional} />
      </div>
    </>
  );
}
