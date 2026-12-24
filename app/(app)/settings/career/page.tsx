import type { Metadata } from "next";
import Link from "next/link";
import { PathPreferencesForm } from "@/components/profile/path-preferences";
import { PageHeader } from "@/components/shell/page-header";
import { careerPaths } from "@/services/paths";
import { getPreferences } from "@/services/preferences";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Career preferences" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

export default async function CareerPreferencesPage() {
  const choice = await getPreferences(await requireViewer());
  return <>
    <PageHeader title="Career preferences">What you are looking for. We use it to choose and rank your offers. Not sure about the path? <Link href="/roadmap" className="text-primary underline underline-offset-4">Compare the roles on your roadmap</Link></PageHeader>
    <PathPreferencesForm paths={careerPaths} value={choice} />
  </>;
}
