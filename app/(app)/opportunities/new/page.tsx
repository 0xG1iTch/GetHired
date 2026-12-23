import type { Metadata } from "next";
import { OfferForm } from "@/components/offers/offer-form";
import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { knownSkills, skillLabel } from "@/lib/skills";
import { listCompanies } from "@/services/companies";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Add an offer" };

export default async function AddOfferPage() {
  const viewer = await requireViewer();
  const companies = await listCompanies(viewer);
  return <>
    <BackLink href="/opportunities?scope=mine" label="Added by me" />
    <PageHeader title="Add an offer">Found an offer somewhere else? Add it to see how you fit, prepare for it and track it here.</PageHeader>
    <OfferForm companies={companies.filter((c) => !c.isFictional)} skills={[...knownSkills].toSorted((a, b) => skillLabel(a).localeCompare(skillLabel(b)))} reviewer={viewer.isReviewer} />
  </>;
}
