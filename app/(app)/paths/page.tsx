import type { Metadata } from "next";
import Link from "next/link";
import { RoleMap } from "@/components/paths/role-map";
import { RoleScore, shownText, stepText } from "@/components/paths/role-score";
import { PathPreferencesForm } from "@/components/profile/path-preferences";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { careerMap } from "@/services/career-map";
import { careerPaths } from "@/services/paths";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Career paths" };

// Owner: Aymane. Every role in the catalogue, how close this student is, and what connects them (ARCH-35).
export default async function PathsPage() {
  const viewer = await requireViewer();
  const { standings, choice, rows } = await careerMap(viewer);
  const chosen = standings.find((role) => role.id === choice.pathId);
  const started = rows.some((row) => row.status === "confirmed");
  return <>
    <PageHeader title="Career paths">{standings.length} kinds of work, how close you are to each one, and what to add next.</PageHeader>
    {!started && <Note title="Every score starts at 0" href="/profile" action="Check my skills">Confirm the skills your projects show, and this page tells you which roles you are closest to.</Note>}
    <section aria-labelledby="map" className="map-section">
      <h2 id="map">How the roles connect</h2>
      <p>Choose a role to see what it is, what you already show, and which roles are one step away.</p>
      <RoleMap roles={standings} chosen={choice.pathId} />
    </section>
    <section aria-labelledby="all" className="mt-10">
      <h2 id="all" className="text-2xl font-semibold">All roles, {started ? "closest first" : "in no special order"}</h2>
      <p className="mt-1 text-muted-foreground">A score says how close your confirmed skills are to the work. Nobody reaches 100, because the last points come from doing the job.</p>
      <ol className="role-list">{standings.map((role) => <li key={role.id}>
        <div className="min-w-0">
          <h3><Link href={`/paths/${role.id}`}>{role.title}</Link>{role.id === chosen?.id && <span className="micro"> Your path</span>}</h3>
          <p>{role.about}</p>
          {role.shown.length > 0 && <p className="why"><b>You show</b> {shownText(role.shown, 3)}</p>}
          {role.next[0] && <p className="why"><b>Add next</b> {stepText(role.next[0])}</p>}
        </div>
        <RoleScore score={role.score} />
      </li>)}</ol>
    </section>
    <PathPreferencesForm paths={careerPaths} value={choice} />
  </>;
}
