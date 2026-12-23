// S3, SRC-04. Consume only offer IDs, never provider descriptions or application links.
import { z } from "zod";
import type { SourcePolicy } from "@/lib/contracts";

const Page = z.array(z.object({ id: z.number().int().positive() })).max(100);
export async function offerAccess(token: string, policy: SourcePolicy) {
  const { allow } = policy;
  if (policy.id !== "intra-offers" || policy.scope !== "42" || policy.isFictional ||
    !allow.retrieve || !allow.display || !allow.store || !allow.rank || !policy.retentionDays) return [];
  const ids = new Set<string>();
  const signal = AbortSignal.timeout(8000);
  for (let page = 1; page <= 5; page++) {
    const url = new URL("https://api.intra.42.fr/v2/offers");
    url.searchParams.set("page[number]", String(page));
    url.searchParams.set("page[size]", "100");
    const res = await fetch(url,{ headers:{ Authorization:"Bearer " + token }, cache:"no-store", redirect:"error", signal });
    if (!res.ok) return [];
    const rows = Page.safeParse(await res.json());
    if (!rows.success) return [];
    const before = ids.size;
    for (const row of rows.data) ids.add(String(row.id));
    if (before === ids.size || rows.data.length < 100) break;
    await new Promise(resolve => setTimeout(resolve,550));
  }
  return [...ids];
}
