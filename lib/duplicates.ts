// The same thing under another address or a slightly different name. Used by the forms, the server and the Review page alike.
import { cityKey, findCity } from "./cities";

const tracking = /^(?:utm_\w+|trk\w*|trackingid|refid|gclid|fbclid|lipi|ebp|originalsubdomain|igshid|mc_[ce]id|trid|oga|src|source)$/i;
/** One address for one page: without www, tracking codes and the last slash. A LinkedIn or Indeed job is its own number, whatever page shows it. */
export function canonicalLink(raw: string): string {
  if (raw.startsWith("mailto:") || !URL.canParse(raw)) return raw.trim().toLowerCase();
  const url = new URL(raw), host = url.hostname.toLowerCase().replace(/^www\./, "");
  const linkedin = /(?:^|\.)linkedin\.com$/.test(host) && (/\/jobs\/view\/(?:[^/]*-)?(\d{6,})/.exec(url.pathname)?.[1] ?? url.searchParams.get("currentJobId"));
  const indeed = /(?:^|\.)indeed\.[a-z.]+$/.test(host) && (url.searchParams.get("jk") ?? url.searchParams.get("vjk"));
  if (linkedin || indeed) return linkedin ? `linkedin:${linkedin}` : `indeed:${indeed}`;
  const kept = [...url.searchParams].filter(([name]) => !tracking.test(name)).toSorted(([a], [b]) => a.localeCompare(b));
  return `${host}${url.pathname.replace(/\/+$/, "").toLowerCase()}${kept.length ? `?${new URLSearchParams(kept)}` : ""}`;
}
export const sameLink = (a: string, b: string) => canonicalLink(a) === canonicalLink(b);

const filler = new Set("stage stages stagiaire stagiaires pfe pfa internship intern alternance cdi cdd job offre emploi de du des la le les en et the an of and in for to au aux un une maroc morocco fin etudes end studies remote hybride edition 2026 2027 2028".split(" "));
const wordsOf = (title: string) => new Set(title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 1 && !filler.has(w) && !findCity(w)));
/** From 0 to 1: how many of the words that matter two titles share. */
export function alike(a: string, b: string): number {
  const x = wordsOf(a), y = wordsOf(b), both = [...x].filter((w) => y.has(w)).length;
  return x.size && y.size ? both / (x.size + y.size - both) : 0;
}
const NEAR = 0.6;
const closest = <T,>(all: readonly T[], score: (item: T) => number, limit: number) => all.map((item) => [item, score(item)] as const).filter(([, s]) => s >= NEAR).toSorted((a, b) => b[1] - a[1]).slice(0, limit).map(([item]) => item);

export type OfferKey = { id: string | null; title: string; companyId: string | null; city: string | null; engagement: string; applyUrl: string };
/** Offers that look like this one: the same page, or a close title at the same company, for the same kind of work, in the same city or none. */
export const similarOffers = <T extends OfferKey>(offer: OfferKey, all: readonly T[], limit = 2): T[] => closest(all, (o) => o.id === offer.id ? 0 : sameLink(o.applyUrl, offer.applyUrl) ? 2
  : offer.companyId && o.companyId === offer.companyId && o.engagement === offer.engagement && (!o.city || !offer.city || cityKey(o.city) === cityKey(offer.city)) ? alike(o.title, offer.title) : 0, limit);

export type EventKey = { id: string | null; title: string; startsOn: string | null; endsOn: string | null; url: string };
/** Events that look like this one: the same page, or a close name on the same days. Two editions of one event are two events. */
export const similarEvents = <T extends EventKey>(event: EventKey, all: readonly T[], limit = 2): T[] => closest(all, (e) => {
  if (e.id === event.id) return 0;
  const meet = !e.startsOn || !event.startsOn || (e.startsOn <= (event.endsOn ?? event.startsOn) && event.startsOn <= (e.endsOn ?? e.startsOn));
  return meet ? sameLink(e.url, event.url) ? 2 : alike(e.title, event.title) : 0;
}, limit);
