import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError, Field } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { PageContext } from "@/components/chat/page-context";
import { PageHeader } from "@/components/shell/page-header";
import { Note } from "@/components/shell/note";
import { BackLink } from "@/components/shell/trail";
import { FitMeter } from "@/components/opportunities/fit";
import { fitText } from "@/lib/fit";
import { AskBars } from "@/components/companies/asks";
import { CompanyLogo } from "@/components/companies/logo";
import { People1337 } from "@/components/companies/people";
import { ApplyGuide } from "@/components/opportunities/apply-guide";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { day } from "@/lib/day";
import { emailRoute } from "@/lib/apply";
import { asks, isBroad, rolesAsked } from "@/lib/market";
import { formStoriesAt } from "@/lib/survey";
import { community } from "@/services/community";
import { evidence } from "@/services/evidence";
import { recentOffers } from "@/services/market";
import { showsOf } from "@/services/roles";
import { companyCards, myCompanies } from "@/services/companies";
import { liveOffers } from "@/services/jobs";
import { companyPlacements, matching } from "@/services/matching";
import { storyAuthors } from "@/services/stories";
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
  const [stories, placements, openings, offers, [facts], mine, lately, rows] = await Promise.all([
    community.getExperiences(viewer, company.id, field).catch(() => null),
    companyPlacements(viewer, company, field ? [field] : Field.options),
    matching.findOpenings(viewer),
    company.isFictional ? [] : liveOffers(viewer),
    companyCards(viewer, [company.id]), myCompanies(viewer), company.isFictional ? [] : recentOffers(viewer, company.id), evidence.listEvidence(viewer),
  ]);
  const authors = await storyAuthors(viewer, (stories ?? []).map((s) => s.id));
  const own = mine.find((c) => c.id === company.id && c.status !== "published");
  const roles = openings.filter((m) => m.job.companyId === company.id && (!field || m.job.field === field));
  // Someone aiming at this company sees everything it has open, also outside their own preferences.
  const more = offers.filter((job) => job.companyId === company.id && (!field || job.field === field) && !roles.some((m) => m.job.id === job.id));
  const link = "text-primary underline underline-offset-4", shown = new Set(showsOf(rows).keys()), kinds = rolesAsked(lately), wanted_ = asks(lately);
  const known_ = facts ? ([["Sector", facts.sector], ["Hires", [facts.hires.includes("morocco") && (facts.cities.join(", ") || "In Morocco"), facts.hires.includes("remote") && "Remotely", facts.hires.includes("abroad") && `Only in other countries${facts.country ? `: ${facts.country}` : ""}`].filter(Boolean).join(" · ") || facts.cities.join(", ") || null]] as const) : [];
  return (
    <>
      <BackLink href="/companies" label="Companies" />
      <PageContext selected={{ kind: "company", id: company.id }} visibleJobIds={roles.slice(0, 50).map((m) => m.job.id)} label={company.name} />
      <div className="mt-4 flex items-center gap-4">{!company.isFictional && <CompanyLogo name={company.name} logo={facts?.logo} />}<div className="min-w-0">
        <PageHeader title={company.name}>{company.isFictional ? "Fictional demo company." : facts?.about ?? "We only know this company's name so far."}</PageHeader></div></div>
      {known && <p role="status" className="mb-4">We already have this company, so we opened its page instead of making a copy.</p>}
      {own && <Note title={own.status === "waiting" ? "Waiting for a reviewer" : "Not shared"}>{own.reason ? `The reviewer's reason: ${own.reason}. ` : ""}You added this company. Only you see it for now.</Note>}
      {!company.isFictional && !facts?.checkedOn && !own && <p className="mb-6"><Link href={`/companies/new?name=${encodeURIComponent(company.name)}`} className={link}>Tell us more about it</Link></p>}
      {facts?.checkedOn && <section aria-label="Facts" className="mb-6">
        <dl className="role-facts">{known_.map(([name, value]) => value && <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          {facts.website && <div><dt>Website</dt><dd className="break-words"><a href={facts.website} target="_blank" rel="noreferrer" className={link}>{new URL(facts.website).hostname.replace(/^www\./, "")}</a></dd></div>}
          <div><dt>Careers page</dt><dd>{facts.careersUrl ? <a href={facts.careersUrl} target="_blank" rel="noreferrer" className={link}>See all its openings</a> : "None found on its site"}</dd></div></dl>
        <p className="mt-3 text-sm text-muted-foreground">From public sources, mostly its own site, checked {day(facts.checkedOn)}. GetHired has no partnership with it.</p>
      </section>}
      <div className="mb-6 grid gap-6">
        <People1337 company={company.name} isFictional={company.isFictional} placements={placements} stories={(stories?.length ?? 0) + (company.isFictional ? 0 : formStoriesAt(company.id).length)} href="#stories" />
        {lately.length > 0 && <section className="rounded-lg border p-5" aria-labelledby="lately">
          <h2 id="lately" className="text-2xl font-semibold">What it asks for lately</h2>
          <p className="mt-2">{isBroad(lately) ? `It hires for many kinds of work, so there is no single stack to learn. Prepare for the kind you want.` : `Counted from ${lately.length === 1 ? "one offer" : `its ${lately.length} offers`} of the last weeks, so it changes when they do.`}</p>
          {kinds.length > 0 && <div className="kinds">{kinds.slice(0, 6).map(({ role, offers: n }) => <Link key={role.id} href={`/roadmap/${role.id}`}>{role.title}<b>{n}</b></Link>)}</div>}
          {wanted_.length > 0 ? <AskBars asks={wanted_} of={lately.length} shown={shown} /> : <p className="mt-3 text-muted-foreground">Its offers name no skill we know.</p>}
        </section>}
      </div>
      <Form action={`/companies/${encodeURIComponent(company.id)}`} replace scroll={false} className="mb-6 flex flex-wrap items-end gap-4">
        <label>Field
          <select key={field} name="field" defaultValue={field ?? ""} className="ml-2 rounded border bg-background p-2">
            <option value="">All fields</option>
            {Field.options.map((f) => <option key={f} value={f}>{fieldLabels[f]}</option>)}
          </select>
        </label>
        <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Show</button>
      </Form>
      <div className="grid gap-6">
        <section className="rounded-lg border p-5">
          <h2 className="text-2xl font-semibold">{company.isFictional ? "Openings for you" : "Live offers"}</h2>
          {!roles.length && (more.length
            ? <Note title="Its offers are outside your preferences" href="/settings/career" action="Change my career preferences">They are the other type of work, internship or job. You can still open them below.</Note>
            : <Note title={`No live offer${field ? " in this field" : ""} right now`} href={facts?.careersUrl ? undefined : "/opportunities"} action="See the live offers">{facts?.careersUrl ? "Its own careers page, linked above, may have newer ones." : "We add an offer when the employer publishes one we can check."}</Note>)}
          <ul className="mt-3 grid gap-5">
            {roles.map((m) => (
              <li key={m.job.id}>
                <Link href={`/opportunities/${encodeURIComponent(m.job.id)}`} className="text-lg text-primary underline underline-offset-4">{m.job.title}</Link>
                <p className="mb-2 text-sm text-muted-foreground">{m.job.engagement === "internship" ? "Internship" : "Job"} · {m.job.city ?? "Morocco, city not given"} · posted {day(m.job.postedOn)} · {fitText(m)}</p>
                <div className="max-w-md"><FitMeter match={m} /></div>
              </li>
            ))}
          </ul>
          {more.length > 0 && <><h3 className="mt-5 font-semibold">Outside your preferences</h3><ul className="mt-2 grid gap-2">{more.map((job) => (
            <li key={job.id}><a href={job.applyUrl} target="_blank" rel="noreferrer" className={link}>{job.title}</a>{emailRoute(job.applyUrl) && " (by email)"} · {job.engagement} · {job.city ?? "Morocco"} · posted {day(job.postedOn)}</li>))}</ul></>}
        </section>
        {facts?.applyEmail && <ApplyGuide to={facts.applyEmail} subject="" title={null} company={company.name} internship tracked={false} proof={[]} />}
        <OthersEncountered companyId={company.id} stories={stories} authors={authors} isFictional={company.isFictional} />
      </div>
    </>
  );
}
