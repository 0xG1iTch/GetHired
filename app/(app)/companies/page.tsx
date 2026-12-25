import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { CompanyLogo } from "@/components/companies/logo";
import { hasWords } from "@/lib/search";
import { fitText } from "@/lib/fit";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import "@/components/companies/companies.css";
import { Button } from "@/components/ui/button";
import { DemoMark } from "@/components/ui/marks";
import { companyCards, listCompanies, myCompanies, type CompanyCard, type MyCompany } from "@/services/companies";
import { matching } from "@/services/matching";
import { companiesWithStories } from "@/services/community";
import { liveOffers } from "@/services/jobs";
import { OWN_SOURCE } from "@/lib/offers";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { formStoriesAt } from "@/lib/survey";
import { companiesForViewer } from "@/services/recommendations";
import { requireViewer } from "../viewer";
import { removeCompanyAction } from "./actions";

export const metadata: Metadata = { title: "Companies" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const href = (id: string) => `/companies/${encodeURIComponent(id)}`;

const PAGE = 12, STEP = 24;
const count = (n: number, one: string, many: string) => n > 0 && `${n} ${n === 1 ? one : many}`;
function Cards({ cards, open, stories }: { cards: CompanyCard[]; open: Map<string, number>; stories: (id: string) => number }) {
  return <ul className="company-list">{cards.map((c) => <li key={c.id}>
    <CompanyLogo name={c.name} logo={c.logo} />
    <div>
      <h3><Link href={href(c.id)}>{c.name}</Link></h3>
      <p>{[c.sector, c.cities.join(", ")].filter(Boolean).join(" · ")}</p>
      <p className="company-about">{c.about}</p>
      {(open.has(c.id) || stories(c.id) > 0) && <p className="company-facts">{[count(open.get(c.id) ?? 0, "live offer", "live offers"), count(stories(c.id), "student story", "student stories")].filter(Boolean).map((fact) => <b key={String(fact)}>{fact}</b>)}</p>}
    </div></li>)}</ul>;
}

const added: Record<string, string> = {
  sent: "Sent to a reviewer. You can already use it in your offers and experiences.",
  published: "Published. Every student can find it now.",
  removed: "Removed.",
  gone: "That one changed in the meantime, so nothing was done.",
};
const state = (c: MyCompany) => c.status === "published" ? "Every student can see it." : c.status === "waiting" ? "Waiting for a reviewer. Only you see it for now." : `Not shared${c.reason ? `: ${c.reason.charAt(0).toLowerCase()}${c.reason.slice(1)}` : ""}. Only you see it.`;

// Owner: Aymane. Facts, never a rating (PROD-11).
export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; sector?: string | string[]; city?: string | string[]; list?: string; show?: string; added?: string }> }) {
  const viewer = await requireViewer();
  const params = await searchParams;
  const [q, sector, city] = [params.q, params.sector, params.city].map((value) => (typeof value === "string" ? value.trim().slice(0, 100) : ""));
  const filtering = Boolean(q || sector || city);
  const [cards, offers, told, { demo, fits }, names, mine] = await Promise.all([
    companyCards(viewer), liveOffers(viewer), companiesWithStories(viewer).catch(() => []),
    matching.findOpenings(viewer).then(async (matches) => ({ demo: await companiesForViewer(viewer, matches.filter((m) => m.job.isFictional)),
      // The ranking of Live offers: your fit first, then how many 1337 students worked there. One place in the list for each company (UX-98).
      fits: [...new Set(matches.filter((m) => !m.job.isFictional && m.job.sourceId !== OWN_SOURCE && !m.insufficientDetail).map((m) => m.job.companyId))] })),
    q ? listCompanies(viewer) : [], myCompanies(viewer),
  ]);
  const addHref = `/companies/new${q ? `?name=${encodeURIComponent(q)}` : ""}`;
  const open = new Map([...Map.groupBy(offers, (job) => job.companyId)].map(([id, jobs]) => [id, jobs.length]));
  const otherNames = new Map(names.map((c) => [c.id, c.aliases]));
  const shown = cards.filter((c) => (!sector || c.sector === sector) && (!city || c.cities.includes(city))
    && hasWords([c.name, ...(otherNames.get(c.id) ?? []), c.sector, c.about, ...c.cities].join(" "), q));
  const stories = (id: string) => formStoriesAt(id).length + told.filter((c) => c.id === id).length;
  const rank = (id: string) => open.has(id) ? 0 : stories(id) > 0 ? 1 : 2;
  // One list, the most useful first. The tabs narrow it; a new search or filter starts again from all of it.
  const lists = [
    { id: "", title: "All", of: [...shown].sort((a, b) => rank(a.id) - rank(b.id)) },
    { id: "you", title: "Best for you", of: fits.flatMap((id) => shown.find((c) => c.id === id) ?? []) },
    { id: "hiring", title: "Hiring now", of: shown.filter((c) => open.has(c.id)) },
    { id: "told", title: "With a story", of: shown.filter((c) => stories(c.id) > 0) },
  ].filter((list) => !list.id || list.of.length > 0);
  const list = lists.find(({ id }) => id === params.list) ?? lists[0], visible = Math.max(PAGE, Math.min(1000, Number(params.show) || PAGE)), left = list.of.length - visible;
  const to = (change: Record<string, string>) => { const next = new URLSearchParams(Object.entries({ q, sector, city, ...change }).filter(([, value]) => value)); return `/companies${next.size ? `?${next}` : ""}`; };
  const bySector = [...Map.groupBy(cards.filter((c) => c.sector), (c) => c.sector!)].map(([name, all]) => [name, all.length] as const).toSorted((a, b) => b[1] - a[1]);
  // We know the names of many more employers than we have checked facts for.
  const nameOnly = q ? names.filter((c) => !c.isFictional && !cards.some((card) => card.id === c.id) && hasWords([c.name, ...c.aliases].join(" "), q)) : [];
  const options = (values: (string | null)[]) => [...new Set(values)].filter((value) => value !== null).toSorted((a, b) => a.localeCompare(b));
  return (
    <>
      <PageHeader title="Companies" action={<Button asChild variant="outline" className="h-11 px-5"><Link href={addHref}>Add a company</Link></Button>}>
        What each one does, what it asks for, and how students got in. Facts, not a rating.
      </PageHeader>
      {params.added && Object.hasOwn(added, params.added) && <p role="status" className="mb-4">{added[params.added]}</p>}
      <FilterForm action="/companies" values={{ q, sector, city }} className="offer-search company-search">
        <label className="offer-query"><span className="sr-only">Search</span><Search size={17} aria-hidden="true" /><input name="q" type="search" defaultValue={q} placeholder="Name, field or city" /></label>
        <label><span className="sr-only">Kind of company</span><select name="sector" defaultValue={sector}><option value="">All kinds</option>{bySector.map(([name, n]) => <option key={name} value={name}>{name} ({n})</option>)}</select></label>
        <label><span className="sr-only">City</span><select name="city" defaultValue={city}><option value="">All cities</option>{options(cards.flatMap((c) => c.cities)).map((c) => <option key={c}>{c}</option>)}</select></label>
        {filtering && <Link href="/companies" scroll={false} className="inline-flex min-h-11 items-center text-primary underline">Clear<Pending /></Link>}
      </FilterForm>
      {!filtering && mine.length > 0 && <details id="yours" className="more scroll-mt-5" open={Boolean(params.added)}><summary><h2 className="text-lg font-semibold">Companies you added ({mine.length})</h2></summary>
        <ul className="divide-y border-t">{mine.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="min-w-0"><Link href={href(c.id)} className="text-primary underline underline-offset-4">{c.name}</Link><p className="text-sm text-muted-foreground">{state(c)}</p></div>
          {c.status !== "published" && <form action={removeCompanyAction}><input type="hidden" name="companyId" value={c.id} /><button className="min-h-11 text-sm underline" aria-label={`Remove ${c.name}`}>Remove</button></form>}</li>)}</ul></details>}

      {shown.length > 0 && <>
        <nav aria-label="Lists" className="tabs mt-4">{lists.map(({ id, title, of }) => <Link key={title} href={to({ list: id })} aria-current={id === list.id ? "page" : undefined} scroll={false}>{title}<small>{of.length}</small><Pending /></Link>)}</nav>
        <section aria-labelledby="list"><h2 id="list" className="sr-only">{list.title}</h2>
          {list.id === "you" && <p className="my-3 text-sm text-muted-foreground">Ordered by your best offer at each company: how well it fits you, then how many 1337 students worked there. It is not your chance of being hired.</p>}
          <Cards cards={list.of.slice(0, visible)} open={open} stories={stories} />
          {left > 0 && <p className="mt-4"><Button asChild variant="outline" className="h-11 px-5"><Link href={to({ list: list.id, show: String(visible + STEP) })} replace scroll={false}>Show {Math.min(STEP, left)} more</Link></Button></p>}
          {list.of.slice(0, visible).some((c) => !open.has(c.id)) && <p className="mt-4 text-sm text-muted-foreground">No live offer on a card means we have none from them today. Their careers page is one tap away.</p>}</section></>}
      {nameOnly.length > 0 && <section aria-labelledby="names" className="mt-8"><h2 id="names" className="text-lg font-semibold">We only know the name so far</h2>
        <ul className="mt-2">{nameOnly.slice(0, 30).map((c) => <li key={c.id}><Link href={href(c.id)} className="inline-block py-2 text-primary underline underline-offset-4">{c.name}</Link></li>)}</ul></section>}
      {filtering && !shown.length && !nameOnly.length && <Note title="No company matches" href={addHref} action="Add this company">Try fewer words first. If we really don&apos;t have it, add it: a reviewer confirms it, then everyone can find it.</Note>}

      {!filtering && demo.length > 0 && (
        <section aria-labelledby="demo" className="mt-10">
          <h2 id="demo" className="mb-3 text-xl font-semibold">Example companies <DemoMark /></h2>
          <ul className="divide-y border-y">{demo.map(({ company, matches: [best] }) => (
            <li key={company.id} className="py-4">
              <Link href={href(company.id)} className="text-primary underline underline-offset-4">{company.name}</Link>
              <p>Best for you: {best.job.title} · {fitText(best)}</p>
              <PlacementLine match={best} />
            </li>))}</ul>
        </section>
      )}
    </>
  );
}
