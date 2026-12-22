import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { community } from "@/services/community";
import { matching } from "@/services/matching";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Opportunities" };

// Owner: Mohamed. A plain list from the services until the opportunities screen is built.
export default async function OpportunitiesPage() {
  const viewer = await requireViewer();
  const matches = await matching.findOpenings(viewer);
  const companies = await Promise.all(matches.map((m) => community.getCompany(viewer, m.job.companyId)));

  return (
    <>
      <PageHeader title="Opportunities">
        Ordered by fit with your confirmed skills. When two jobs fit about the same, the company where more 1337 students have worked comes first.
      </PageHeader>
      <ol className="divide-y border-y">
        {matches.map((m, i) => (
          <li key={m.job.id} className="flex flex-col gap-1 py-5">
            <h2 className="text-xl font-semibold">{m.job.title}, {companies[i].name}</h2>
            <p>Fit {m.fit.toFixed(1)}</p>
            <p className="text-muted-foreground">
              {m.placement.visible ? `${m.placement.count} from 1337 worked here (self-reported)` : "Limited shared history"}
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}
