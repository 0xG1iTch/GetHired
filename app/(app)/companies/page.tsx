import type { Metadata } from "next";
import Link from "next/link";
import { MatchReasons } from "@/components/opportunities/match-reasons";
import { PageHeader } from "@/components/shell/page-header";
import { matching } from "@/services/matching";
import { companiesForViewer } from "@/services/recommendations";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Companies" };

// Owner: Aymane. Stories and the company page come with Y4 and Y5.
export default async function CompaniesPage() {
  const viewer = await requireViewer();
  const companies = await companiesForViewer(viewer, await matching.findOpenings(viewer));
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
        {companies.map(({ company, matches: [best, ...others] }) => (
          <li key={company.id} className="flex flex-col gap-2 py-5">
            {company.isFictional && <p className="text-xs font-semibold uppercase text-muted-foreground">Fictional demo company</p>}
            <h2 className="text-xl font-semibold">{company.name}</h2>
            <p>
              Best for you:{" "}
              <Link href={`/opportunities/${encodeURIComponent(best.job.id)}`} className="text-primary underline underline-offset-4">
                {best.job.title}
              </Link>
              , fit {best.fit.toFixed(1)} / 100
            </p>
            <MatchReasons match={best} />
            <p className="text-muted-foreground">
              {best.placement.visible
                ? `${best.placement.count} from 1337 worked here in ${best.job.field} (self-reported, last 3 years)`
                : "Limited shared history"}
            </p>
            {others.length > 0 && (
              <p className="text-sm text-muted-foreground">Also open: {others.map((m) => m.job.title).join(", ")}</p>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
