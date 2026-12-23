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

export const metadata: Metadata = { title: "Connections" };

const connectHref: Record<Connection["provider"], string | null> = { github: "/auth/sign-in", "42": "/api/connect/42" };

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ intra?: string; github?: string }> }) {
  const { intra, github } = await searchParams;
  const viewer = await requireViewer();
  const [connections, experiences] = await Promise.all([identity.listConnections(viewer), listMyExperiences(viewer)]);
  return (
    <>
      <PageHeader title="Connected accounts">
        Refresh GitHub to import public repositories. Connect 42 to import completed cursus projects. Piscine exercises are excluded.
      </PageHeader>
      {github === "retry" && <p role="alert">GitHub could not refresh your repositories. Your existing projects are safe. Retry below.</p>}
      {github && /^[1-9]\d*$/.test(github) && <p role="status">Your chosen GitHub repositories are up to date.</p>}
      {intra && <p role={intra === "failed" || intra === "unavailable" ? "alert" : "status"} className="mb-4">{intra === "connected" ? "42 linked. Validated 42cursus projects synced. Review them on your profile." : intra === "disconnected" ? "42 disconnected. Its confirmed evidence needs review." : "42 could not connect. Your existing projects are safe. Try connecting again."}</p>}
      <div className="mb-5 flex flex-wrap gap-4">
        <Link href="/profile/import" className="text-primary underline">Choose GitHub repositories</Link>
        {connections.some(c => c.provider === "github" && c.status === "connected") && <RefreshGithub />}
        {connections.some(c => c.provider === "42" && c.status === "connected") && <a href="/api/connect/42" className="text-primary underline">Refresh 42cursus projects</a>}
        {connections.some(c => c.provider === "42" && c.status === "connected") && <form action={disconnectIntraAction}><button className="text-primary underline">Disconnect 42</button></form>}
      </div>
      <ul className="divide-y border-y">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]} />
        ))}
      </ul>
      <Button asChild variant="outline" size="lg" className="mt-8 h-11 px-5">
        <Link href="/profile">Review projects and skills</Link>
        {experiences.length ? <Link href="/profile">Continue to my profile</Link> : <Link href="/experiences/new">Continue</Link>}
      </Button>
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
