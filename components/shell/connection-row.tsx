import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, LoaderIcon } from "lucide-react";
import type { Connection } from "@/lib/contracts";
import { Button } from "@/components/ui/button";

const providers = {
  github: { name: "GitHub", gives: "Signs you in. You choose which repositories to import." },
  "42": { name: "42 Intra", gives: "Imports validated 42cursus projects and skips the Piscine." },
} satisfies Record<Connection["provider"], unknown>;

const states = {
  "not-connected": { label: "Not connected", Icon: CircleDashedIcon, action: "Connect" },
  importing: { label: "Importing your projects", Icon: LoaderIcon, action: null },
  connected: { label: "Connected", Icon: CircleCheckIcon, action: null },
  failed: { label: "Import failed. Nothing you had was removed.", Icon: CircleAlertIcon, action: "Try again" },
} satisfies Record<Connection["status"], unknown>;

// connectHref is null while the provider's route doesn't exist: the button then says so instead of leading nowhere.
export function ConnectionRow({ connection, connectHref, children }: { connection: Connection; connectHref: string | null; children?: React.ReactNode }) {
  const { name, gives } = providers[connection.provider];
  const { label, Icon, action } = states[connection.status];
  return (
    <li className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <strong className="text-xl font-semibold">{name}</strong>
        <p className="text-muted-foreground">{gives}</p>
        <p className={connection.status === "failed" ? "flex items-center gap-2 text-destructive" : "flex items-center gap-2"}>
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          {label}
          {connection.status === "connected" && connection.login && ` as ${connection.login}`}
        </p>
        {children}
      </div>
      {action &&
        (connectHref ? (
          <Button asChild size="lg" className="h-11 px-5">
            {/* A plain link: this leaves the app for the provider's own sign-in page. */}
            <a href={connectHref}>{action} {name}</a>
          </Button>
        ) : (
          <div className="flex flex-col gap-1 sm:items-end">
            <Button size="lg" className="h-11 px-5" disabled>{action} {name}</Button>
            <p className="text-sm text-muted-foreground">Not available in this demo yet.</p>
          </div>
        ))}
    </li>
  );
}
