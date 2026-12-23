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

// Mohamed: put the route here once it exists ("42" is "/api/connect/42" in A3, GitHub import is A4).
const connectHref: Record<Connection["provider"], string | null> = { github: "/profile/import", "42": "/api/connect/42" };

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ intra?: string }> }) {
  const { intra } = await searchParams;
  const viewer = await requireViewer();
  const [connections, experiences] = await Promise.all([identity.listConnections(viewer), listMyExperiences(viewer)]);
  return (
    <>
      <PageHeader title="Connections">
        Each account works on its own. If one fails, the other keeps working and your projects stay.
      </PageHeader>
      {intra && <p role={intra === "failed" || intra === "unavailable" ? "alert" : "status"} className="mb-4">{intra === "connected" ? "42 linked. Completed projects imported; review your contributions on your profile." : intra === "disconnected" ? "42 disconnected. Its confirmed evidence needs review." : "42 could not connect. Your existing projects are safe. Try connecting again."}</p>}
      <div className="mb-5 flex flex-wrap gap-4">
        <Link href="/profile/import" className="text-primary underline">Choose GitHub repositories</Link>
        <a href="/api/connect/42" className="text-primary underline">Connect or refresh 42 projects</a>
        {connections.some(c => c.provider === "42" && c.status === "connected") && <form action={disconnectIntraAction}><button className="text-primary underline">Disconnect 42</button></form>}
      </div>
      <ul className="divide-y border-y">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]} />
        ))}
      </ul>
      <Button asChild variant="outline" size="lg" className="mt-8 h-11 px-5">
        {experiences.length ? <Link href="/profile">Continue to my profile</Link> : <Link href="/experiences/new">Continue</Link>}
      </Button>
      <details className="mt-12 border-t pt-5">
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
