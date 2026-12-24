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
      <PageHeader title="Start with one project.">
        Choose a GitHub repository or link 42. Confirm your contribution to see which careers it supports. You can also add a skill by hand.
      </PageHeader>
      {github === "retry" && <p role="alert">GitHub could not refresh your repositories. Your existing projects are safe. Retry below.</p>}
      {github && /^[1-9]\d*$/.test(github) && <p role="status">Your chosen GitHub repositories are up to date.</p>}
      <ConnectedAccounts connections={connections} projects={projects} intra={intra} />
      <section className="note mt-8" aria-label="Next step">
        <p className="font-semibold">Find a direction from your work</p>
        <p className="mt-1 text-muted-foreground">No work history needed. Only skills you confirm count toward your recommendations.</p>
        <Button asChild size="lg" className="mt-3 h-11 px-5"><Link href="/agent">{projects.length ? "Review my skills" : "Continue without importing"}</Link></Button>
        {!experiences.length && <p className="mt-4 text-sm"><Link className="underline underline-offset-4" href="/stories/new?next=profile">Add a past internship or application</Link> · Optional</p>}
      </section>
      <p className="mt-12"><Link href="/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
      <p className="mt-4"><Link href="/settings" className="text-primary underline">Account settings</Link></p>
    </>
  );
}
