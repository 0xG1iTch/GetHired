import type { Metadata } from "next";
import { NotBuiltYet, PageHeader } from "@/components/shell/page-header";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My profile" };

// Owner: Mohamed. Placeholder until the profile screen is built.
export default async function ProfilePage() {
  await requireViewer();
  return (
    <>
      <PageHeader title="My profile">Your projects and the skills they show. Only the ones you confirm are used.</PageHeader>
      <NotBuiltYet>You will review each skill here, then confirm it or remove it.</NotBuiltYet>
    </>
  );
}
