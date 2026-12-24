import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { deleteAccountAction } from "../../connections/actions";

export const metadata = { title: "Privacy & data" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

export default function PrivacySettings() {
  return (
    <>
      <PageHeader title="Privacy & data">Your profile is private. You decide what other students can learn from your experience.</PageHeader>
      <section className="border-b py-6">
        <h2 className="text-xl">Privacy and sharing</h2>
        <p className="mt-1 text-muted-foreground">Choose whether each experience counts toward hiring history. Sharing an interview story is separate.</p>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-primary underline underline-offset-4">
          <Link href="/settings/experiences">Manage sharing by experience</Link>
          <Link href="/privacy">What we keep and who sees it</Link>
        </div>
      </section>
      <section className="py-6">
        <h2 className="text-xl">Account deletion</h2>
        <details className="mt-5 border-t pt-5">
          <summary className="w-fit cursor-pointer py-2 underline">Delete my account</summary>
          <form data-online-only action={deleteAccountAction} className="flex flex-col items-start gap-3 pt-2">
            <p>This deletes your profile, projects, experiences, stories and connections, and removes you from every count. You can&apos;t undo it.</p>
            <label className="flex items-start gap-3 [&_input]:mt-1"><input type="checkbox" name="understood" required /> I understand that everything is deleted for good.</label>
            <Button type="submit" variant="outline" className="h-11 px-4">Delete my account for good</Button>
          </form>
        </details>
      </section>
    </>
  );
}
