import { RefreshGithub } from "@/components/profile/project-import";
import { deleteAccountAction, disconnectIntraAction } from "./actions";
import type { Metadata } from "next";
import Link from "next/link";
import type { Connection } from "@/lib/contracts";
import { ConnectionRow } from "@/components/shell/connection-row";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { listMyExperiences } from "@/services/experiences";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Connected accounts" };

const connectHref: Record<Connection["provider"], string | null> = { github: "/auth/sign-in", "42": "/api/connect/42" };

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
      {intra && <p role={intra === "failed" || intra === "unavailable" ? "alert" : "status"} className="mb-4">{intra === "connected" ? "42 linked. Validated 42cursus projects synced. Review them on your profile." : intra === "disconnected" ? "42 disconnected. Its confirmed evidence needs review." : "42 could not connect. Your existing projects are safe. Try connecting again."}</p>}
      <ul className="accounts">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]} projects={c.status === "connected" ? projects.filter((p) => p.source === c.provider).length : undefined}>
            {c.status === "connected" && (c.provider === "github"
              ? <><Button asChild size="lg" className="h-11 px-5"><Link href="/profile/import">Choose repositories</Link></Button><RefreshGithub /></>
              : <><Button asChild size="lg" className="h-11 px-5"><a href="/api/connect/42">Refresh my 42 projects</a></Button><form action={disconnectIntraAction}><button>Disconnect</button></form></>)}
          </ConnectionRow>
        ))}
      </ul>
      <section className="note mt-8" aria-label="Next step">
        <p className="font-semibold">{experiences.length ? "Next: check your skills" : "Next: tell us where you worked or applied"}</p>
        <p className="mt-1 text-muted-foreground">{experiences.length ? "Your projects suggest skills. Confirm the ones you really used, and your offers are ranked with them." : "It takes a minute, it stays private, and you can skip it."}</p>
        <Button asChild size="lg" className="mt-3 h-11 px-5">
          {experiences.length ? <Link href="/profile">Continue to my profile</Link> : <Link href="/experiences/new">Continue</Link>}
        </Button>
      </section>
      <p className="mt-12"><Link href="/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
      <details className="mt-5 border-t pt-5">
        <summary className="w-fit cursor-pointer py-2 underline">Delete my account</summary>
        <form action={deleteAccountAction} className="flex flex-col items-start gap-3 pt-2">
          <p>This deletes your profile, projects, experiences, stories and connections, and removes you from every count. You can&apos;t undo it.</p>
          <label className="flex items-start gap-3 [&_input]:mt-1"><input type="checkbox" name="understood" required /> I understand that everything is deleted for good.</label>
          <Button type="submit" variant="outline" className="h-11 px-4">Delete my account for good</Button>
        </form>
      </details>
    </>
  );
}
