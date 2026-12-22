// Liveness only: a database or model outage must not make the platform restart a healthy app.
export const dynamic = "force-dynamic";

export const GET = () => Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
