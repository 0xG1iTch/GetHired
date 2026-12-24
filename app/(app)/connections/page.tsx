import { ConnectedAccounts } from "./connected-accounts";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { listMyExperiences } from "@/services/experiences";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Connected accounts" };

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ intra?: string; github?: string }> }) {
  const { intra, github } = await searchParams;
  const viewer = await requireViewer();
  const [connections, experiences] = await Promise.all([identity.listConnections(viewer), listMyExperiences(viewer)]);
  return (
    <>
      <PageHeader title="Connected accounts">
        Choose which GitHub repositories to add. Connect 42 to import completed cursus projects. Piscine exercises are excluded.
      </PageHeader>
      {github === "retry" && <p role="alert">GitHub could not refresh your repositories. Your existing projects are safe. Retry below.</p>}
      {github && /^[1-9]\d*$/.test(github) && <p role="status">Your chosen GitHub repositories are up to date.</p>}
      <ConnectedAccounts connections={connections} intra={intra} />
      <Button asChild variant="outline" size="lg" className="mt-8 h-11 px-5">
        {experiences.length ? <Link href="/profile">Continue to my profile</Link> : <Link href="/experiences/new">Continue</Link>}
      </Button>
      <p className="mt-12"><Link href="/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
      <p className="mt-4"><Link href="/settings" className="text-primary underline">Account settings</Link></p>
    </>
  );
}
