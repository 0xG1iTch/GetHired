import type { Metadata } from "next";
import { NotBuiltYet, PageHeader } from "@/components/shell/page-header";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "My experiences" };

// Owner: Aymane. Placeholder until Y2.
export default async function ExperiencesPage() {
  await requireViewer();
  return (
    <>
      <PageHeader title="My experiences">Your interviews, internships and jobs. They stay private unless you choose to share them.</PageHeader>
      <NotBuiltYet>You will add an experience here and decide, separately, what to share.</NotBuiltYet>
    </>
  );
}
