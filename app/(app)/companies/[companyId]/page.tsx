import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError, Field } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { PageContext } from "@/components/chat/page-context";
import { PageHeader } from "@/components/shell/page-header";
import { CompanyLogo } from "@/components/companies/logo";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { day } from "@/lib/day";
import { community } from "@/services/community";
import { companyCards } from "@/services/companies";
import { liveOffers } from "@/services/jobs";
import { companyPlacements, matching } from "@/services/matching";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Company" };

// Y5. Facts and approved stories, never a rating (PROD-11).
export default async function CompanyPage({ params, searchParams }: { params: Promise<{ companyId: string }>; searchParams: Promise<{ field?: string | string[] }> }) {
  const viewer = await requireViewer();
  const { companyId } = await params;
  const field = Field.safeParse((await searchParams).field).data;
  let company;
  try { company = await community.getCompany(viewer, companyId); } catch (e) { if (e instanceof AppError && e.code === "not-found") notFound(); throw e; }
  const [stories, placements, openings, offers, [facts]] = await Promise.all([
    community.getExperiences(viewer, company.id, field).catch(() => null),
    companyPlacements(viewer, company, field ? [field] : Field.options),
    matching.findOpenings(viewer),
    company.isFictional ? [] : liveOffers(viewer),
    companyCards(viewer, [company.id]),
  ]);
  const roles = openings.filter((m) => m.job.companyId === company.id && (!field || m.job.field === field));
  // Someone aiming at this company sees everything it has open, also outside their own preferences.
  const more = offers.filter((job) => job.companyId === company.id && (!field || job.field === field) && !roles.some((m) => m.job.id === job.id));
  const link = "text-primary underline underline-offset-4";
  return (
    <>
      <Link href="/companies" className="text-primary underline">Back to companies</Link>
      <PageContext selected={{ kind: "company", id: company.id }} visibleJobIds={roles.slice(0, 50).map((m) => m.job.id)} />
      <div className="mt-4 flex items-center gap-4">{!company.isFictional && <CompanyLogo name={company.name} logo={facts?.logo} />}<div className="min-w-0">
        <PageHeader title={company.name}>{company.isFictional ? "Fictional demo company." : facts?.about ?? "We only know this company's name so far."}</PageHeader></div></div>
      {facts?.checkedOn && <section aria-label="Facts" className="mb-6 rounded-lg border p-5">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">Sector</dt><dd>{facts.sector}</dd>
          <dt className="text-muted-foreground">Cities</dt><dd>{facts.cities.join(", ") || "Not confirmed yet"}</dd>
          <dt className="text-muted-foreground">Website</dt><dd className="break-words">{facts.website && <a href={facts.website} target="_blank" rel="noreferrer" className={link}>{new URL(facts.website).hostname.replace(/^www\./, "")}</a>}</dd>
          <dt className="text-muted-foreground">Careers page</dt><dd>{facts.careersUrl ? <a href={facts.careersUrl} target="_blank" rel="noreferrer" className={link}>See all its openings</a> : "We found none on its site"}</dd>
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">From the company&apos;s own site and offers, checked {day(facts.checkedOn)}. GetHired has no partnership with it.</p>
      </section>}
      <form className="mb-6 flex flex-wrap items-end gap-4">
        <label>Field
          <select key={field} name="field" defaultValue={field ?? ""} className="ml-2 rounded border bg-background p-2">
            <option value="">All fields</option>
            {Field.options.map((f) => <option key={f} value={f}>{fieldLabels[f]}</option>)}
          </select>
        </label>
        <button className="rounded bg-primary px-4 py-2 text-primary-foreground">Show</button>
      </form>
      <div className="grid gap-6">
        <section className="rounded-lg border p-5">
          <h2 className="text-2xl font-semibold">{company.isFictional ? "Openings for you" : "Live offers"}</h2>
          {!roles.length && <p className="mt-3">{more.length ? "None of its offers match your preferences" : "No live offer here"}{field ? " in this field" : ""} right now.</p>}
          <ul className="mt-3 grid gap-2">
            {roles.map((m) => (
              <li key={m.job.id}>
                <Link href={`/opportunities/${encodeURIComponent(m.job.id)}`} className="text-primary underline underline-offset-4">{m.job.title}</Link>
                {" "}· {m.job.engagement} · {m.job.city ?? "Morocco"} · posted {day(m.job.postedOn)} · Fit {m.fit.toFixed(1)} / 100
              </li>
            ))}
          </ul>
          {more.length > 0 && <><h3 className="mt-5 font-semibold">Outside your preferences</h3><ul className="mt-2 grid gap-2">{more.map((job) => (
            <li key={job.id}><a href={job.applyUrl} target="_blank" rel="noreferrer" className={link}>{job.title}</a> · {job.engagement} · {job.city ?? "Morocco"} · posted {day(job.postedOn)}</li>))}</ul></>}
        </section>
        <OthersEncountered stories={stories} placements={placements} isFictional={company.isFictional} />
      </div>
    </>
  );
}
