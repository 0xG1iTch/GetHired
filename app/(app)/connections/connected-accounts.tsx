import { RefreshGithub } from "@/components/profile/project-import";
import { disconnectIntraAction } from "./actions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Connection, Project } from "@/lib/contracts";
import { ConnectionRow } from "@/components/shell/connection-row";

export function ConnectedAccounts({ connections, projects, intra, settings = false }: {
  connections: Connection[];
  projects: Pick<Project, "source">[];
  intra?: string;
  settings?: boolean;
}) {
  const connectHref = { github: "/auth/sign-in", "42": settings ? "/api/connect/42?from=settings" : "/api/connect/42" };
  return (
    <>
      {intra && <p role={intra === "failed" || intra === "unavailable" ? "alert" : "status"} className="mb-4">{intra === "connected" ? "42 linked. Validated 42cursus projects synced. Review them on your profile." : intra === "disconnected" ? "42 disconnected. Its confirmed evidence needs review." : "42 could not connect. Your existing projects are safe. Try connecting again."}</p>}
      <ul className="accounts">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]} projects={c.status === "connected" ? projects.filter((p) => p.source === c.provider).length : undefined}>
            {c.status === "connected" && (c.provider === "github"
              ? <><Button asChild size="lg" className="h-11 px-5"><Link href="/settings/projects/import">Choose repositories</Link></Button><RefreshGithub /></>
              : <><Button asChild size="lg" className="h-11 px-5"><a href={connectHref["42"]}>Refresh my 42 projects</a></Button>
                <Link href="/opportunities?scope=42" className="underline">42 Intra offers</Link>
                <form data-online-only action={disconnectIntraAction}>
                  {settings && <input type="hidden" name="from" value="settings" />}
                  <button>Disconnect</button>
                </form></>)}
          </ConnectionRow>
        ))}
      </ul>
    </>
  );
}
