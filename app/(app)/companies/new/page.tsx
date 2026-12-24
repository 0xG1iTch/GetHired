import type { Metadata } from "next";
import { CompanyForm } from "@/components/companies/company-form";
import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { companyCards, listCompanies } from "@/services/companies";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Add a company" };

export default async function AddCompanyPage({ searchParams }: { searchParams: Promise<{ name?: string | string[] }> }) {
  const viewer = await requireViewer();
  const [companies, cards, { name }] = await Promise.all([listCompanies(viewer), companyCards(viewer), searchParams]);
  return <>
    <BackLink href="/companies" label="Companies" />
    <PageHeader title="Add a company">Only the name is required. The more you add, the faster a reviewer can check it.</PageHeader>
    <CompanyForm companies={companies.filter((c) => !c.isFictional)} detailed={cards.map((c) => c.id)} start={typeof name === "string" ? name.slice(0, 100) : ""} reviewer={viewer.isReviewer} />
  </>;
}
