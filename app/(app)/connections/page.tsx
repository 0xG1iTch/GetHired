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
  const [connections, experiences, projects] = await Promise.all([identity.listConnections(viewer), listMyExperiences(viewer), identity.listProjects(viewer)]);
  return (
    <>
      <PageHeader title="Connected accounts">
        Your projects come from here. They suggest your skills, and your skills rank the offers.
      </PageHeader>
      {github === "retry" && <p role="alert">GitHub could not refresh your repositories. Your existing projects are safe. Retry below.</p>}
      {github && /^[1-9]\d*$/.test(github) && <p role="status">Your chosen GitHub repositories are up to date.</p>}
      <ConnectedAccounts connections={connections} projects={projects} intra={intra} />
      <section className="note mt-8" aria-label="Next step">
        <p className="font-semibold">{experiences.length ? "Next: check your skills" : "Next: tell us where you worked or applied"}</p>
        <p className="mt-1 text-muted-foreground">{experiences.length ? "Your projects suggest skills. Confirm the ones you really used, and your offers are ranked with them." : "It takes a minute, it stays private, and you can skip it."}</p>
        <Button asChild size="lg" className="mt-3 h-11 px-5">
          {experiences.length ? <Link href="/settings/projects">Continue to my profile</Link> : <Link href="/stories/new?next=profile">Continue</Link>}
        </Button>
      </section>
      <p className="mt-12"><Link href="/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
      <p className="mt-4"><Link href="/settings" className="text-primary underline">Account settings</Link></p>
    </>
  );
}
