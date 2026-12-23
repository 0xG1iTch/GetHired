import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { PathPreferencesForm } from "@/components/profile/path-preferences";
import { careerPaths, suggestPaths } from "@/services/paths";
import { getPreferences } from "@/services/preferences";
import { requireViewer } from "../viewer";
export const metadata: Metadata = { title: "Career paths" };
export default async function PathsPage() {
  const viewer = await requireViewer();
  const [suggestions, value] = await Promise.all([suggestPaths(viewer), getPreferences(viewer)]);
  return <>
    <PageHeader title="Career paths">{suggestions.some(s => s.evidenceIds.length)
      ? "Your confirmed work suggests these directions. You can choose any path."
      : <>These are examples until you confirm a skill in <Link className="text-primary underline" href="/profile">your profile</Link>. You can choose any path now.</>}</PageHeader>
    <ul className="grid gap-4 sm:grid-cols-3">{suggestions.map(s => <li key={s.pathId} className="rounded-lg border p-5">
      <p className="text-sm capitalize text-muted-foreground">{s.label} suggestion</p>
      <h2 className="mt-2 text-xl font-semibold">{careerPaths.find(p => p.id === s.pathId)?.title}</h2>
      <p className="mt-3 text-sm">{s.uncertainty}</p>{s.clarifyingQuestion && <p className="mt-3 text-sm">{s.clarifyingQuestion}</p>}
      {s.evidenceIds.length > 0 && <Link className="mt-3 block text-sm text-primary underline" href="/profile">Review {s.evidenceIds.length} supporting evidence items</Link>}
    </li>)}</ul>
    <PathPreferencesForm paths={careerPaths} value={value} />
  </>;
}
