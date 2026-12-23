import type { Metadata } from "next";
import Link from "next/link";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { MatchReasons } from "@/components/opportunities/match-reasons";
import { PageHeader } from "@/components/shell/page-header";
import { matching } from "@/services/matching";
import { companiesWithStories } from "@/services/community";
import { companiesForViewer } from "@/services/recommendations";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Companies" };

// Owner: Aymane.
export default async function CompaniesPage() {
  const viewer = await requireViewer();
  const [companies, told] = await Promise.all([
    matching.findOpenings(viewer).then((matches) => companiesForViewer(viewer, matches)),
    companiesWithStories(viewer).catch(() => []),
  ]);
  const others = told.filter((c) => !companies.some(({ company }) => company.id === c.id));
  return (
    <>
      <PageHeader title="Companies">
        Companies with openings for you, in the same order as your job list. These are facts, not a rating.
      </PageHeader>
      {!companies.length && (
        <p className="rounded-lg border p-6">
          No company has an opening for your preferences right now.{" "}
          <Link href="/paths" className="text-primary underline">Edit preferences</Link>
        </p>
      )}
      <ol className="divide-y border-y">
        {companies.map(({ company, matches: [best, ...more] }) => (
          <li key={company.id} className="flex flex-col gap-2 py-5">
            {company.isFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo company</p>}
            <h2 className="text-xl font-semibold"><Link href={`/companies/${encodeURIComponent(company.id)}`} className="text-primary underline underline-offset-4">{company.name}</Link></h2>
            <p>
              Best for you:{" "}
              <Link href={`/opportunities/${encodeURIComponent(best.job.id)}`} className="text-primary underline underline-offset-4">
                {best.job.title}
              </Link>
              , fit {best.fit.toFixed(1)} / 100
            </p>
            <MatchReasons match={best} />
            <PlacementLine match={best} />
            {more.length > 0 && (
              <p className="text-sm text-muted-foreground">Also open: {more.map((m) => m.job.title).join(", ")}</p>
            )}
          </li>
        ))}
      </ol>
      {others.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Also described by students</h2>
          <p className="text-muted-foreground">No opening for you here right now, but someone shared a story.</p>
          <ul className="mt-2">
            {others.map((c) => (
              <li key={c.id}><Link href={`/companies/${encodeURIComponent(c.id)}`} className="inline-block py-2 text-primary underline underline-offset-4">{c.name}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
