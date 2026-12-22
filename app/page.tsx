import { community } from "@/services/community";
import { identity } from "@/services/identity";
import { matching } from "@/services/matching";

// Skeleton page: proves screens -> services works. Y1 and M2 replace it.
export default async function Home() {
  const viewer = await identity.getViewer();
  if (!viewer) return <main className="p-8">Sign in to see your jobs.</main>;
  const matches = await matching.findOpenings(viewer);
  const companies = await Promise.all(matches.map((m) => community.getCompany(viewer, m.job.companyId)));

  return (
    <main className="mx-auto w-full max-w-2xl p-8">
      <h1 className="text-3xl font-semibold">GetHired</h1>
      <p className="mt-2">Demo data. These companies and jobs are invented.</p>
      <ol className="mt-6 space-y-3">
        {matches.map((m, i) => (
          <li key={m.job.id} className="rounded-lg border p-4">
            <h2 className="font-semibold">{m.job.title}, {companies[i].name}</h2>
            <p>Fit {m.fit.toFixed(1)}</p>
            <p>{m.placement.visible ? `${m.placement.count} from 1337 worked here (self-reported)` : "Limited shared history"}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
