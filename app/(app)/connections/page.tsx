import type { Metadata } from "next";
import Link from "next/link";
import type { Connection } from "@/lib/contracts";
import { ConnectionRow } from "@/components/shell/connection-row";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Connections" };

// Mohamed: put the route here once it exists ("42" is "/api/connect/42" in A3, GitHub import is A4).
const connectHref: Record<Connection["provider"], string | null> = { github: null, "42": null };

export default async function ConnectionsPage() {
  const connections = await identity.listConnections(await requireViewer());
  return (
    <>
      <PageHeader title="Connections">
        Each account works on its own. If one fails, the other keeps working and your projects stay.
      </PageHeader>
      <ul className="divide-y border-y">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]} />
        ))}
      </ul>
      <Button asChild variant="outline" size="lg" className="mt-8 h-11 px-5">
        <Link href="/profile">Continue to my profile</Link>
      </Button>
    </>
  );
}
