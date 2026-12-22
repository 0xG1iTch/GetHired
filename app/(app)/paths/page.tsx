import type { Metadata } from "next";
import { NotBuiltYet, PageHeader } from "@/components/shell/page-header";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Career paths" };

// Owner: Mohamed. Placeholder until the paths screen is built.
export default async function PathsPage() {
  await requireViewer();
  return (
    <>
      <PageHeader title="Career paths">Up to three directions, each with the projects that support it.</PageHeader>
      <NotBuiltYet>You will compare paths here and choose the one that ranks your jobs.</NotBuiltYet>
    </>
  );
}
