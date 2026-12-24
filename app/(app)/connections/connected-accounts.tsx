import { RefreshGithub } from "@/components/profile/project-import";
import { disconnectIntraAction } from "./actions";
import Link from "next/link";
import type { Connection } from "@/lib/contracts";
import { ConnectionRow } from "@/components/shell/connection-row";

export function ConnectedAccounts({ connections, intra, settings = false }: {
  connections: Connection[];
  intra?: string;
  settings?: boolean;
}) {
  const connectHref = { github: "/auth/sign-in", "42": settings ? "/api/connect/42?from=settings" : "/api/connect/42" };
  return (
    <>
      {intra && <p role={intra === "failed" || intra === "unavailable" ? "alert" : "status"} className="mb-4">{intra === "connected" ? "42 linked. Validated 42cursus projects synced. Review them on your profile." : intra === "disconnected" ? "42 disconnected. Its confirmed evidence needs review." : "42 could not connect. Your existing projects are safe. Try connecting again."}</p>}
      <ul className="divide-y border-y">
        {connections.map((c) => (
          <ConnectionRow key={c.provider} connection={c} connectHref={connectHref[c.provider]}>
            {c.status === "connected" && (
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-primary underline-offset-4">
                {c.provider === "github" ? (
                  <>
                    <Link className="underline" href="/profile/import">Choose GitHub repositories</Link>
                    <RefreshGithub />
                  </>
                ) : (
                  <>
                    <a className="underline" href={connectHref["42"]}>Refresh 42cursus projects</a>
                    <form action={disconnectIntraAction}>
                      {settings && <input type="hidden" name="from" value="settings" />}
                      <button className="underline">Disconnect 42</button>
                    </form>
                  </>
                )}
              </div>
            )}
          </ConnectionRow>
        ))}
      </ul>
    </>
  );
}
