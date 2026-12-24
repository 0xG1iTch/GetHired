import Link from "next/link";
import { LogOut } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { ThemeChoice } from "@/components/shell/theme-toggle";
import { Button } from "@/components/ui/button";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";

export const metadata = { title: "General settings" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const connections = await identity.listConnections(viewer);
  const login = connections.find(c => c.provider === "github" && c.status === "connected")?.login;
  return (
    <>
      <PageHeader title="General" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-y py-6">
        <div>
          <h2 className="text-xl">{login ? "@" + login : "Your account"}</h2>
          <p className="text-muted-foreground">{viewer.isReviewer ? "Student and reviewer" : "Student"}</p>
        </div>
        <Link className="inline-block min-h-6 text-primary underline underline-offset-4" href="/settings/profile">View my profile</Link>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-4 border-b py-6">
        <div>
          <h2 className="text-xl">Appearance</h2>
          <p className="text-muted-foreground">Saved in this browser.</p>
        </div>
        <ThemeChoice />
      </section>
      <section className="py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Session</h2>
          <form action="/auth/sign-out" method="post">
            <Button type="submit" variant="outline" className="h-11"><LogOut aria-hidden="true" />Sign out</Button>
          </form>
        </div>
      </section>
    </>
  );
}
