import type { Metadata } from "next";
import Link from "next/link";
import { PageContext } from "@/components/chat/page-context";
import { MoroccoMap, type MapOffer } from "@/components/map/morocco-map";
import { PageHeader } from "@/components/shell/page-header";
import { Note } from "@/components/shell/note";
import { findCity } from "@/lib/cities";
import { logoOf } from "@/lib/logos";
import { placeOffer } from "@/lib/offer-map";
import { companyCards } from "@/services/companies";
import { liveOffers } from "@/services/jobs";
import { getPreferences } from "@/services/preferences";
import { requireViewer } from "../../viewer";
import "@/components/events/events.css";

export const metadata: Metadata = { title: "Map of offers" };

// UX-97. The offers of the Live offers list, by city. An offer that names no city says so.
export default async function MapPage() {
  const viewer = await requireViewer();
  const [live, preferences] = await Promise.all([liveOffers(viewer), getPreferences(viewer)]);
  const companies = new Map((await companyCards(viewer, [...new Set(live.map((j) => j.companyId))])).map((c) => [c.id, c]));
  const all: MapOffer[] = live.map((j) => { const company = companies.get(j.companyId); return { id: j.id, title: j.title, company: company?.name ?? "Company", type: j.engagement, ...placeOffer(j, company) }; });
  const logos = Object.fromEntries([...companies.values()].map((c) => [c.name, c.logo ?? logoOf(c.id)])), mine = preferences.preferences.cities.map(findCity).find((city) => all.some((o) => o.city === city)) ?? null;
  return <>
    <PageHeader title="Offers on the map">Tap a city to see its live offers. Drag, pinch or use the buttons to zoom.</PageHeader>
    <PageContext selected={null} visibleJobIds={all.slice(0, 50).map((o) => o.id)} label={`${all.length} offers on the map`} />
    {all.length ? <MoroccoMap all={all} logos={logos} start={mine} /> : <Note title="No live offer right now" href="/opportunities" action="Back to Live offers" />}
    <p className="mt-4 text-sm text-muted-foreground">A brighter city has more offers. The links only join the cities. Map shape from Natural Earth. <Link href="/opportunities" className="underline underline-offset-4">See the same offers as a list</Link>.</p>
  </>;
}
