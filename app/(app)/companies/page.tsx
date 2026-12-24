import type { Metadata } from "next";
import Link from "next/link";
import { CompanyLogo } from "@/components/companies/logo";
import { fitText } from "@/lib/fit";
import { PlacementLine } from "@/components/opportunities/placement-line";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { companyCards, listCompanies, myCompanies, type CompanyCard, type MyCompany } from "@/services/companies";
import { matching } from "@/services/matching";
import { companiesWithStories } from "@/services/community";
import { liveOffers } from "@/services/jobs";
import { companiesForViewer } from "@/services/recommendations";
import { requireViewer } from "../viewer";
import { removeCompanyAction } from "./actions";

export const metadata: Metadata = { title: "Companies" };

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const href = (id: string) => `/companies/${encodeURIComponent(id)}`;
const field = "h-11 w-full rounded-md border border-input bg-background px-3";

function Cards({ cards, open }: { cards: CompanyCard[]; open: Map<string, number> }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
      {cards.map((c) => (
        <li key={c.id} className="flex gap-4 rounded-lg border bg-card p-4">
          <CompanyLogo name={c.name} logo={c.logo} />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold break-words"><Link href={href(c.id)} className="underline underline-offset-4">{c.name}</Link></h3>
            <p className="text-sm text-muted-foreground">{[c.sector, c.cities.join(", ")].filter(Boolean).join(" · ")}</p>
            <p className="mt-1">{c.about}</p>
            {open.has(c.id) && <p className="mt-1 font-medium text-primary">{open.get(c.id)} live {open.get(c.id) === 1 ? "offer" : "offers"}</p>}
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
export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; sector?: string | string[]; city?: string | string[]; added?: string }> }) {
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
  const hiring = shown.filter((c) => open.has(c.id));
  const others = shown.filter((c) => !open.has(c.id));
  // We know the names of many more employers than we have checked facts for.
  const nameOnly = q ? names.filter((c) => !c.isFictional && !cards.some((card) => card.id === c.id) && plain([c.name, ...c.aliases].join(" ")).includes(plain(q))) : [];
  const options = (values: (string | null)[]) => [...new Set(values)].filter((value) => value !== null).toSorted((a, b) => a.localeCompare(b));
  return (
    <>
      <PageHeader title="Companies">
        Real companies that hire in Morocco. Pick one to see what it does, where it recruits, its live offers and what students shared. These are facts, not a rating.
      </PageHeader>
      {params.added && Object.hasOwn(added, params.added) && <p role="status" className="mb-4">{added[params.added]}</p>}
      <form className="grid items-end gap-4 sm:grid-cols-3">
        <label className="grid gap-1">Search<input name="q" type="search" key={q} defaultValue={q} placeholder="Name, field or city" className={field} /></label>
        <label className="grid gap-1">Sector<select name="sector" key={sector} defaultValue={sector} className={field}><option value="">All sectors</option>{options(cards.map((c) => c.sector)).map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="grid gap-1">City<select name="city" key={city} defaultValue={city} className={field}><option value="">All cities</option>{options(cards.flatMap((c) => c.cities)).map((c) => <option key={c}>{c}</option>)}</select></label>
        <div className="flex items-center gap-4"><Button type="submit" className="h-11 px-5">Search</Button>{filtering && <Link href="/companies" className="text-primary underline">Clear</Link>}</div>
      </form>
      <p className="mt-4">Can&apos;t find one? <Link href={addHref} className="text-primary underline underline-offset-4">Add a company</Link></p>
      {!filtering && mine.length > 0 && <section id="yours" aria-labelledby="yours-title" className="mt-8 scroll-mt-5"><h2 id="yours-title" className="text-xl font-semibold">Companies you added</h2>
        <ul className="mt-2 divide-y border-y">{mine.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="min-w-0"><Link href={href(c.id)} className="text-primary underline underline-offset-4">{c.name}</Link><p className="text-sm text-muted-foreground">{state(c)}</p></div>
          {c.status !== "published" && <form action={removeCompanyAction}><input type="hidden" name="companyId" value={c.id} /><button className="min-h-11 text-sm underline" aria-label={`Remove ${c.name}`}>Remove</button></form>}</li>)}</ul></section>}

      {hiring.length > 0 && <section aria-labelledby="hiring" className="mt-8"><h2 id="hiring" className="text-xl font-semibold">Hiring now ({hiring.length})</h2><Cards cards={hiring} open={open} /></section>}
      {others.length > 0 && <section aria-labelledby="others" className="mt-8"><h2 id="others" className="text-xl font-semibold">{hiring.length ? "More companies" : "Companies"} ({others.length})</h2>
        <p className="text-muted-foreground">We have no live offer from them today. Their careers page is one tap away.</p><Cards cards={others} open={open} /></section>}
      {nameOnly.length > 0 && <section aria-labelledby="names" className="mt-8"><h2 id="names" className="text-xl font-semibold">We only know the name so far</h2>
        <ul className="mt-2">{nameOnly.slice(0, 30).map((c) => <li key={c.id}><Link href={href(c.id)} className="inline-block py-2 text-primary underline underline-offset-4">{c.name}</Link></li>)}</ul></section>}
      {filtering && !shown.length && !nameOnly.length && <Note title="No company matches" href={addHref} action="Add this company">Try fewer words first. If we really don&apos;t have it, add it: a reviewer confirms it, then everyone can find it.</Note>}

      {!filtering && told.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Described by students</h2>
          <ul className="mt-2">{told.map((c) => <li key={c.id}><Link href={href(c.id)} className="inline-block py-2 text-primary underline underline-offset-4">{c.name}</Link>{c.isFictional && " (fictional demo)"}</li>)}</ul>
        </section>
      )}
      {!filtering && demo.length > 0 && (
        <details className="mt-8"><summary className="w-fit cursor-pointer py-3 text-xl font-semibold">Fictional demo companies ({demo.length})</summary>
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
