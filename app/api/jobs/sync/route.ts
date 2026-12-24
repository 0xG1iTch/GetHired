// Called by .github/workflows/offers.yml 4 times a day. No secret to leak: it takes no input, returns only counts,
// and the database lets one run through per six-hour slot, whoever calls.
import { checkFailed, checkOffers } from "@/services/offer-check";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export async function POST() {
  try {
    const check = await checkOffers();
    if (!check) return Response.json({ status: "already checked" }, { headers: { "Cache-Control": "no-store" } });
    return Response.json({ status: checkFailed(check) ? "failed" : "ok", ...check }, { status: checkFailed(check) ? 502 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("offer check failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ status: "failed" }, { status: 503 });
  }
}
