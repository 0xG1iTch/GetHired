import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, LoaderIcon } from "lucide-react";
import type { Connection } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import "./accounts.css";

const GitHubMark = () => <svg viewBox="0 0 16 16" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" /></svg>;
const providers = {
  github: { name: "GitHub", gives: "Signs you in. You choose which repositories to import.", mark: <GitHubMark /> },
  "42": { name: "42 Intra", gives: "Imports validated 42cursus projects and skips the Piscine.", mark: "42" },
} satisfies Record<Connection["provider"], unknown>;

const states = {
  "not-connected": { label: "Not connected", Icon: CircleDashedIcon, action: "Connect" },
  importing: { label: "Importing your projects", Icon: LoaderIcon, action: null },
  connected: { label: "Connected", Icon: CircleCheckIcon, action: null },
  failed: { label: "Import failed. Nothing you had was removed.", Icon: CircleAlertIcon, action: "Try again" },
} satisfies Record<Connection["status"], unknown>;

/** One account. `connectHref` is null while the provider's route doesn't exist: the button then says so instead of leading nowhere. `children`: what a connected account can do. */
export function ConnectionRow({ connection, connectHref, projects, children }: { connection: Connection; connectHref: string | null; projects?: number; children?: React.ReactNode }) {
  const { name, gives, mark } = providers[connection.provider];
  const { label, Icon, action } = states[connection.status];
  return (
    <li className="account" data-status={connection.status}>
      <div className="account-head"><span className="account-mark">{mark}</span>
        <div className="min-w-0"><strong className="account-name">{name}</strong>
          <p className="account-state"><Icon aria-hidden="true" className="size-4 shrink-0" />{label}{connection.status === "connected" && connection.login && ` as ${connection.login}`}</p></div></div>
      <p className="text-muted-foreground">{gives}</p>
      {projects !== undefined && <p className="account-count"><strong>{projects}</strong> {projects === 1 ? "project" : "projects"} in your profile</p>}
      <div className="account-actions">
        {action && (connectHref ? (
          <Button asChild size="lg" className="h-11 px-5">
            {/* A plain link: this leaves the app for the provider's own sign-in page. */}
            <a href={connectHref}>{action} {name}</a>
          </Button>
        ) : (
          <div className="flex flex-col gap-1">
            <Button size="lg" className="h-11 px-5" disabled>{action} {name}</Button>
            <p className="text-sm text-muted-foreground">Not available in this demo yet.</p>
          </div>
        ))}
        {children}
      </div>
    </li>
  );
}
