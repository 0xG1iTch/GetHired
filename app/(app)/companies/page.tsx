import type { Metadata } from "next";
import Link from "next/link";
import { CompanyLogo } from "@/components/companies/logo";
import { brand } from "@/lib/brand";
import { fitText } from "@/lib/fit";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import "@/components/events/events.css";
import { Button } from "@/components/ui/button";
import { companyCards, listCompanies, myCompanies, type CompanyCard, type MyCompany } from "@/services/companies";
import { matching } from "@/services/matching";
import { companiesWithStories } from "@/services/community";
import { liveOffers } from "@/services/jobs";
import { FilterForm, Pending } from "@/components/shell/filter-form";
import { formStoriesAt } from "@/lib/survey";
import { companiesForViewer } from "@/services/recommendations";
import { requireViewer } from "../viewer";
import { removeCompanyAction } from "./actions";

export const metadata: Metadata = { title: "Companies" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const href = (id: string) => `/companies/${encodeURIComponent(id)}`;
const field = "h-11 w-full rounded-md border border-input bg-background px-3";

const PAGE = 24;
function Cards({ cards, open, stories }: { cards: CompanyCard[]; open: Map<string, number>; stories: (id: string) => number }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
      {cards.map((c) => (
        <li key={c.id} className="branded flex gap-4 rounded-lg border bg-card p-4" style={brand(c.logo)}>
          <CompanyLogo name={c.name} logo={c.logo} />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold break-words"><Link href={href(c.id)} className="inline-block min-h-6 underline underline-offset-4">{c.name}</Link></h3>
            <p className="text-sm text-muted-foreground">{[c.sector, c.cities.join(", ")].filter(Boolean).join(" · ")}</p>
            <p className="mt-1">{c.about}</p>
            {(open.has(c.id) || stories(c.id) > 0) && <p className="mt-1 font-medium text-primary">{[open.has(c.id) && `${open.get(c.id)} live ${open.get(c.id) === 1 ? "offer" : "offers"}`, stories(c.id) > 0 && `${stories(c.id)} student ${stories(c.id) === 1 ? "story" : "stories"}`].filter(Boolean).join(" · ")}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

const added: Record<string, string> = {
  sent: "Sent to a reviewer. You can already use it in your offers and experiences.",
  published: "Published. Every student can find it now.",
  removed: "Removed.",
  gone: "That one changed in the meantime, so nothing was done.",
};
const state = (c: MyCompany) => c.status === "published" ? "Every student can see it." : c.status === "waiting" ? "Waiting for a reviewer. Only you see it for now." : `Not shared${c.reason ? `: ${c.reason.charAt(0).toLowerCase()}${c.reason.slice(1)}` : ""}. Only you see it.`;

// Owner: Aymane. Facts, never a rating (PROD-11).
export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; sector?: string | string[]; city?: string | string[]; show?: string; added?: string }> }) {
  const viewer = await requireViewer();
  const params = await searchParams;
  const [q, sector, city] = [params.q, params.sector, params.city].map((value) => (typeof value === "string" ? value.trim().slice(0, 100) : ""));
  const filtering = Boolean(q || sector || city);
  const [cards, offers, told, demo, names, mine] = await Promise.all([
    companyCards(viewer), liveOffers(viewer), companiesWithStories(viewer).catch(() => []),
    matching.findOpenings(viewer).then((matches) => companiesForViewer(viewer, matches.filter((m) => m.job.isFictional))),
    q ? listCompanies(viewer) : [], myCompanies(viewer),
  ]);
  const addHref = `/companies/new${q ? `?name=${encodeURIComponent(q)}` : ""}`;
  const open = new Map([...Map.groupBy(offers, (job) => job.companyId)].map(([id, jobs]) => [id, jobs.length]));
  const shown = cards.filter((c) => (!sector || c.sector === sector) && (!city || c.cities.includes(city))
    && plain([c.name, c.sector, c.about, ...c.cities].join(" ")).includes(plain(q)));
  const stories = (id: string) => formStoriesAt(id).length + told.filter((c) => c.id === id).length;
  const hiring = shown.filter((c) => open.has(c.id));
  const known = shown.filter((c) => !open.has(c.id) && stories(c.id) > 0), others = shown.filter((c) => !open.has(c.id) && !known.includes(c)), visible = Math.max(PAGE, Math.min(1000, Number(params.show) || PAGE));
  const to = (change: Record<string, string>) => { const next = new URLSearchParams(Object.entries({ q, sector, city, ...change }).filter(([, value]) => value)); return `/companies${next.size ? `?${next}` : ""}`; };
  const bySector = [...Map.groupBy(cards.filter((c) => c.sector), (c) => c.sector!)].map(([name, list]) => [name, list.length] as const).toSorted((a, b) => b[1] - a[1]);
  const chip = ([name, n]: readonly [string, number]) => <Link key={name} href={to({ sector: sector === name ? "" : name })} aria-current={sector === name ? "page" : undefined} scroll={false}>{name}<small>{n}</small><Pending /></Link>;
  // We know the names of many more employers than we have checked facts for.
  const nameOnly = q ? names.filter((c) => !c.isFictional && !cards.some((card) => card.id === c.id) && plain([c.name, ...c.aliases].join(" ")).includes(plain(q))) : [];
  const options = (values: (string | null)[]) => [...new Set(values)].filter((value) => value !== null).toSorted((a, b) => a.localeCompare(b));
  return (
    <>
      <PageHeader title="Companies" action={<Button asChild variant="outline" className="h-11 px-5"><Link href={addHref}>Add a company</Link></Button>}>
        What each one does, what it asks for, and how students got in. Facts, not a rating.
      </PageHeader>
      {params.added && Object.hasOwn(added, params.added) && <p role="status" className="mb-4">{added[params.added]}</p>}
      <FilterForm action="/companies" values={{ q, city }} className="flex flex-wrap items-end gap-4">
        {sector && <input type="hidden" name="sector" value={sector} />}
        <label className="grid min-w-0 flex-1 basis-64 gap-1">Search<input name="q" type="search" defaultValue={q} placeholder="Name, field or city" className={field} /></label>
        <label className="grid gap-1">City<select name="city" defaultValue={city} className={field}><option value="">All cities</option>{options(cards.flatMap((c) => c.cities)).map((c) => <option key={c}>{c}</option>)}</select></label>
        {filtering && <Link href="/companies" scroll={false} className="inline-flex min-h-11 items-center text-primary underline">Clear<Pending /></Link>}
      </FilterForm>
      <nav aria-label="Kinds of company" className="mt-4"><div className="filters">{bySector.slice(0, 7).map(chip)}</div>
        {bySector.length > 7 && <details open={bySector.slice(7).some(([name]) => name === sector) || undefined}><summary className="flex min-h-11 w-fit cursor-pointer items-center underline">More kinds</summary><div className="filters pt-2">{bySector.slice(7).map(chip)}</div></details>}</nav>
      {!filtering && mine.length > 0 && <section id="yours" aria-labelledby="yours-title" className="mt-8 scroll-mt-5"><h2 id="yours-title" className="text-lg font-semibold">Companies you added</h2>
        <ul className="mt-2 divide-y border-y">{mine.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="min-w-0"><Link href={href(c.id)} className="text-primary underline underline-offset-4">{c.name}</Link><p className="text-sm text-muted-foreground">{state(c)}</p></div>
          {c.status !== "published" && <form action={removeCompanyAction}><input type="hidden" name="companyId" value={c.id} /><button className="min-h-11 text-sm underline" aria-label={`Remove ${c.name}`}>Remove</button></form>}</li>)}</ul></section>}

      {hiring.length > 0 && <section aria-labelledby="hiring" className="mt-8"><h2 id="hiring" className="text-lg font-semibold">Hiring now ({hiring.length})</h2><Cards cards={hiring} open={open} stories={stories} /></section>}
      {known.length > 0 && <section aria-labelledby="told" className="mt-8"><h2 id="told" className="text-lg font-semibold">With a student story ({known.length})</h2><Cards cards={known} open={open} stories={stories} /></section>}
      {others.length > 0 && <section aria-labelledby="others" className="mt-8"><h2 id="others" className="text-lg font-semibold">{hiring.length || known.length ? "More companies" : "Companies"} ({others.length})</h2>
        <p className="text-muted-foreground">We have no live offer from them today. Their careers page is one tap away.</p><Cards cards={others.slice(0, visible)} open={open} stories={stories} />
        {others.length > visible && <p className="mt-5"><Button asChild variant="outline" className="h-11 px-5"><Link href={to({ show: String(visible + PAGE * 2) })} scroll={false}>Show more, {others.length - visible} left</Link></Button></p>}</section>}
      {nameOnly.length > 0 && <section aria-labelledby="names" className="mt-8"><h2 id="names" className="text-lg font-semibold">We only know the name so far</h2>
        <ul className="mt-2">{nameOnly.slice(0, 30).map((c) => <li key={c.id}><Link href={href(c.id)} className="inline-block py-2 text-primary underline underline-offset-4">{c.name}</Link></li>)}</ul></section>}
      {filtering && !shown.length && !nameOnly.length && <Note title="No company matches" href={addHref} action="Add this company">Try fewer words first. If we really don&apos;t have it, add it: a reviewer confirms it, then everyone can find it.</Note>}

      {!filtering && demo.length > 0 && (
        <details className="mt-8"><summary className="w-fit cursor-pointer py-3 text-lg font-semibold">Fictional demo companies ({demo.length})</summary>
          <ul className="divide-y border-y">{demo.map(({ company, matches: [best] }) => (
            <li key={company.id} className="py-4">
              <Link href={href(company.id)} className="text-primary underline underline-offset-4">{company.name}</Link>
              <p>Best for you: {best.job.title} · {fitText(best)}</p>
              <PlacementLine match={best} />
            </li>))}</ul>
        </details>
      )}
    </>
  );
}
