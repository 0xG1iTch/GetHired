import type { Metadata } from "next";
import Link from "next/link";
import { AskBars } from "@/components/companies/asks";
import { RoleMap } from "@/components/paths/role-map";
import { RoleScore, shownText, stepText } from "@/components/paths/role-score";
import { PathPreferencesForm } from "@/components/profile/path-preferences";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { asks, rising } from "@/lib/market";
import { skillLabel } from "@/lib/skills";
import { careerMap } from "@/services/career-map";
import { recentOffers } from "@/services/market";
import { careerPaths } from "@/services/paths";
import { showsOf } from "@/services/roles";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Career preferences" };

// Owner: Aymane. Every role in the catalogue, how close this student is, and what connects them (ARCH-35).
export default async function PathsPage() {
  const viewer = await requireViewer();
  const [{ standings, choice, rows }, market] = await Promise.all([careerMap(viewer), recentOffers(viewer).catch(() => [])]);
  const up = rising(market, new Date().toISOString().slice(0, 10));
  const chosen = standings.find((role) => role.id === choice.pathId);
  const started = rows.some((row) => row.status === "confirmed");
  return <>
    <PageHeader title="Career preferences">{standings.length} kinds of work, how close you are to each one, and what to add next.</PageHeader>
    <PathPreferencesForm paths={careerPaths} value={choice} />
    <div id="career-map" className="mt-10">
    {!started && <Note title="Every score starts at 0" href="/settings/projects" action="Check my skills">Confirm the skills your projects show, and this page tells you which roles you are closest to.</Note>}
    <section aria-labelledby="map" className="map-section">
      <h2 id="map">How the roles connect</h2>
      <p>Choose a role to see what it is, what you already show, and which roles are one step away.</p>
      <RoleMap roles={standings} chosen={choice.pathId} />
    </section>
    </div>
    {market.length > 0 && <section aria-labelledby="market" className="mt-10">
      <h2 id="market" className="text-2xl font-semibold">What the market asks for now</h2>
      <p className="mt-1 text-muted-foreground">Counted from {market.length} real tech offers in Morocco. Choose a skill to see who asks for it.</p>
      <AskBars asks={asks(market)} of={market.length} shown={new Set(showsOf(rows).keys())} max={10} />
      {up.length > 0 && <p className="mt-4"><strong>Asked for more in the last 3 weeks:</strong> {up.map((a) => skillLabel(a.skill)).join(", ")}.</p>}
    </section>}
    <section aria-labelledby="all" className="mt-10">
      <h2 id="all" className="text-2xl font-semibold">All roles, {started ? "closest first" : "in no special order"}</h2>
      <p className="mt-1 text-muted-foreground">A score says how close your confirmed skills are to the work. Nobody reaches 100, because the last points come from doing the job.</p>
      <ol className="role-list">{standings.map((role) => <li key={role.id}>
        <div className="min-w-0">
          <h3><Link href={`/settings/career/${role.id}`}>{role.title}</Link>{role.id === chosen?.id && <span className="micro"> Your path</span>}</h3>
          <p>{role.about}</p>
          {role.shown.length > 0 && <p className="why"><b>You show</b> {shownText(role.shown, 3)}</p>}
          {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
        </div>
        <RoleScore score={role.score} />
      </li>)}</ol>
    </section>
  </>;
}
