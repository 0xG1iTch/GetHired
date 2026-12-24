import Link from "next/link";
import { LogOut } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { ThemeChoice } from "@/components/shell/theme-toggle";
import { Button } from "@/components/ui/button";
import { identity } from "@/services/identity";
import { requireViewer } from "../viewer";
import { ConnectedAccounts } from "../connections/connected-accounts";
import { deleteAccountAction } from "../connections/actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ intra?: string }> }) {
  const viewer = await requireViewer();
  const [connections, projects] = await Promise.all([identity.listConnections(viewer), identity.listProjects(viewer)]);
  const { intra } = await searchParams;
  return (
    <>
      <PageHeader title="Settings" />
      <section id="connections" aria-labelledby="accounts-title">
        <h2 id="accounts-title" className="micro mb-3">Connected accounts</h2>
        <ConnectedAccounts connections={connections} projects={projects} intra={intra} settings />
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 border-b py-6">
        <div>
          <h2 className="text-xl">Appearance</h2>
          <p className="text-muted-foreground">Saved in this browser.</p>
        </div>
        <ThemeChoice />
      </section>
      <section className="border-b py-6">
        <h2 className="text-xl">Privacy and sharing</h2>
        <p className="mt-1 text-muted-foreground">Choose whether each experience counts toward hiring history. Sharing an interview story is separate.</p>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-primary underline underline-offset-4">
          <Link href="/experiences">Manage sharing by experience</Link>
          <Link href="/privacy">What we keep and who sees it</Link>
        </div>
      </section>
      <section className="py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Account</h2>
          <form action="/auth/sign-out" method="post">
            <Button type="submit" variant="outline" className="h-11"><LogOut aria-hidden="true" />Sign out</Button>
          </form>
        </div>
        <details className="mt-5 border-t pt-5">
          <summary className="w-fit cursor-pointer py-2 underline">Delete my account</summary>
          <form action={deleteAccountAction} className="flex flex-col items-start gap-3 pt-2">
            <p>This deletes your profile, projects, experiences, stories and connections, and removes you from every count. You can&apos;t undo it.</p>
            <label className="flex items-start gap-3 [&_input]:mt-1"><input type="checkbox" name="understood" required /> I understand that everything is deleted for good.</label>
            <Button type="submit" variant="outline" className="h-11 px-4">Delete my account for good</Button>
          </form>
        </details>
      </section>
    </>
  );
}
