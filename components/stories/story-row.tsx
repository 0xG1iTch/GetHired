import Link from "next/link";
import { CompanyLogo } from "@/components/companies/logo";
import { Button } from "@/components/ui/button";
import { logoOf } from "@/lib/logos";
import "./stories.css";

/** One story on one row: who, what for, and the one fact that helps someone choose. The story itself opens in place. */
export function StoryRow({ id, company, companyId, about, fact, children }: { id: string; company: string; companyId: string | null; about: React.ReactNode; fact?: [label: string, text: string]; children: React.ReactNode }) {
  return <li><details id={id} className="story-row">
    <summary><CompanyLogo name={company} logo={companyId && logoOf(companyId)} />
      <span><h3>{company}</h3><span>{about}</span>{fact && <span className="story-fact"><small>{fact[0]}</small> {fact[1]}</span>}</span></summary>
    <div>{children}
      {companyId && <p className="mt-2"><Link href={`/companies/${encodeURIComponent(companyId)}`} className="inline-flex min-h-11 items-center underline underline-offset-4">See the {company} page</Link></p>}</div>
  </details></li>;
}

export const SHOWN = 6;
/** The first rows, then one button for the rest. They all stay in the page, so a link to a hidden one still finds it. */
export function StoryRows({ children: rows, first = SHOWN }: { children: React.ReactElement[]; first?: number }) {
  const rest = rows.length - first;
  return <><ul className="story-rows">{rows.slice(0, first)}</ul>
    {rest > 0 && <details className="story-rest"><Button asChild variant="outline" className="h-11 px-5"><summary><span>Show {rest} more</span><span>Show fewer</span></summary></Button>
      <ul className="story-rows">{rows.slice(first)}</ul></details>}</>;
}
