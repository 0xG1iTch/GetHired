import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError, Field } from "@/lib/contracts";
import { fieldLabels } from "@/lib/experience";
import { PageContext } from "@/components/chat/page-context";
import { PageHeader } from "@/components/shell/page-header";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { community } from "@/services/community";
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
  const [stories, placements, openings] = await Promise.all([
    community.getExperiences(viewer, company.id, field).catch(() => null),
    companyPlacements(viewer, company, field ? [field] : Field.options),
    matching.findOpenings(viewer),
  ]);
  const roles = openings.filter((m) => m.job.companyId === company.id && (!field || m.job.field === field));
  return (
    <>
      <Link href="/companies" className="text-primary underline">Back to companies</Link>
      <PageContext selected={{ kind: "company", id: company.id }} visibleJobIds={roles.slice(0, 50).map((m) => m.job.id)} />
      <PageHeader title={company.name}>{company.isFictional ? "Fictional demo company. " : ""}What 1337 students reported here, and the openings you can apply to.</PageHeader>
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
        <OthersEncountered stories={stories} placements={placements} isFictional={company.isFictional} />
        <section className="rounded-lg border p-5">
          <h2 className="text-2xl font-semibold">Openings for you</h2>
          {!roles.length && <p className="mt-3">No opening here matches your preferences{field ? " in this field" : ""} right now.</p>}
          <ul className="mt-3 grid gap-2">
            {roles.map((m) => (
              <li key={m.job.id}>
                <Link href={`/opportunities/${encodeURIComponent(m.job.id)}`} className="text-primary underline underline-offset-4">{m.job.title}</Link>
                {" "}· {m.job.engagement} · Fit {m.fit.toFixed(1)} / 100
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
