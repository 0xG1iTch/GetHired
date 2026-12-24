import { z } from "zod";
import { plainText } from "./boards";

const summary = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(300),
  contract_type: z.string().nullish(),
  valid_at: z.string().nullish(),
  invalid_at: z.string().nullish(),
});
export class IntraDenied extends Error {}

export async function liveOffers(token: string) {
  const url = "https://api.intra.42.fr/v2/offers?sort=-created_at&page%5Bsize%5D=100";
  const request = () => fetch(url, { headers: { Authorization: "Bearer " + token },
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
  let response = await request();
  // A student check follows the OAuth exchange and /me in quick succession.
  if (response.status === 429) {
    const wait = Number(response.headers.get("retry-after") ?? "1");
    if (Number.isFinite(wait) && wait >= 0 && wait <= 3) {
      await new Promise(resolve => setTimeout(resolve, Math.max(1, wait) * 1000));
      response = await request();
    }
  }
  if (response.status === 401 || response.status === 403) throw new IntraDenied();
  if (!response.ok) throw new Error("42 offers unavailable");
  const rows = z.array(z.unknown()).max(100).parse(await response.json());
  const now = Date.now();
  const seen = new Set<number>();
  return rows.flatMap(row => {
    const offer = summary.safeParse(row).data;
    if (!offer || seen.has(offer.id) ||
        (offer.valid_at != null && !(Date.parse(offer.valid_at) <= now)) ||
        (offer.invalid_at != null && !(Date.parse(offer.invalid_at) > now))) return [];
    const title = plainText(offer.title);
    if (!title || title.includes("@")) return [];
    seen.add(offer.id);
    const kind = offer.contract_type === "stage" ? "Internship" :
      offer.contract_type === "cdi" ? "CDI" : offer.contract_type === "cdd" ? "CDD" : "Offer";
    return [{ id: offer.id, title, kind }];
  });
}
export type LiveOffer = Awaited<ReturnType<typeof liveOffers>>[number];
