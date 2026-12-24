import type { Metadata } from "next";
import { OfferForm } from "@/components/offers/offer-form";
import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { companyCards, listCompanies } from "@/services/companies";
import { listJobs } from "@/services/jobs";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Add an offer" };

export default async function AddOfferPage({ searchParams }: { searchParams: Promise<{ link?: string | string[] }> }) {
  const viewer = await requireViewer();
  const [companies, cards, jobs, { link }] = await Promise.all([listCompanies(viewer), companyCards(viewer), listJobs(viewer), searchParams]);
  const start = typeof link === "string" && /^https:\/\//.test(link) && URL.canParse(link) ? link.slice(0, 500) : "";
  return <>
    <BackLink href="/opportunities?scope=mine" label="Added by me" />
    <PageHeader title="Add an offer">Found an offer somewhere else? Add it to see how you fit, prepare for it and track it here.</PageHeader>
    <OfferForm companies={companies.filter((c) => !c.isFictional)} reviewer={viewer.isReviewer} start={start} logos={Object.fromEntries(cards.flatMap((c) => c.logo?.startsWith("/logos/") ? [[c.id, c.logo]] : []))}
      offers={jobs.filter((j) => !j.isFictional).map(({ id, title, companyId, city, engagement, applyUrl }) => ({ id, title, companyId, city, engagement, applyUrl }))} />
  </>;
}
