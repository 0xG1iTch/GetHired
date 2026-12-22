import type { Metadata } from "next";
import { NotBuiltYet, PageHeader } from "@/components/shell/page-header";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Companies" };

// Owner: Aymane. Placeholder until Y3.
export default async function CompaniesPage() {
  await requireViewer();
  return (
    <>
      <PageHeader title="Companies">What 1337 students met in interviews and at work, company by company.</PageHeader>
      <NotBuiltYet>You will read stories by field here, and share your own from any company.</NotBuiltYet>
    </>
  );
}
