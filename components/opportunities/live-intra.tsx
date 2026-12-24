"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { LiveOffer } from "@/sources/intra-live";

export function LiveIntra({ connected, hasOAuth, status }: {
  connected: boolean; hasOAuth: boolean; status?: string;
}) {
  const [offers, setOffers] = useState<LiveOffer[]>();
  const [query, setQuery] = useState("");
  const [error, setError] = useState(status === "failed" || status === "unavailable"
    ? "Couldn’t authorize 42. Try again with your student account." : "");
  const reading = hasOAuth && connected && status === "read";
  const started = useRef(false);
  useEffect(() => {
    if (!reading || started.current) return;
    started.current = true;
    window.history.replaceState(null, "", "/opportunities?scope=42");
    fetch("/api/connect/42/live", { method: "POST", cache: "no-store" })
      .then(async response => {
        if (response.status === 403) {
          setError("Access denied. Check that you signed in with your linked 42 account.");
        } else if (!response.ok) {
          setError("Couldn’t load offers. Start a fresh check with 42.");
        } else setOffers(await response.json());
      }).catch(() => setError("Couldn’t reach 42. Try again."));
  }, [reading]);
  const loading = reading && !offers && !error;
  const visible = offers?.filter(o => (o.title + " " + o.kind).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <section className="tip">
      <h2>Live from 42</h2>
      <p>{!hasOAuth ? "42 sign-in is not configured. You can still browse offers on Intra." : !connected
        ? "Connect your student account to import your projects, then load your offers."
        : "Check up to 100 recent listings. Offers stay on this page and aren’t saved or ranked."}</p>
      {error && <p role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-5">
        {hasOAuth && !loading && <a className="solid" href={connected ? "/api/connect/42?from=live42" : "/api/connect/42?from=offers"}>
          {!connected ? "Connect 42" : offers ? "Refresh from 42" : "Load from 42"}</a>}
        {loading && <span role="status">Checking your Intra offers…</span>}
        <a href="https://companies.intra.42.fr/offers" target="_blank" rel="noreferrer">Browse on Intra <ArrowUpRight className="inline" size={16}/></a>
      </div>
    </section>
    {offers && visible && <>
      {offers.length > 0 && <input type="search" className="my-5 w-full border bg-background p-3"
        placeholder="Search titles or contract types" aria-label="Search Intra offers"
        value={query} onChange={event => setQuery(event.target.value)} />}
      <p role="status" className="offer-status">{!offers.length ? "No active offers in the latest results from 42."
        : !visible.length ? "No titles or contract types match your search." : visible.length + " of " + offers.length + " offers"}</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {visible.map(o => <li key={o.id}>
          <a href={"https://companies.intra.42.fr/offers/" + o.id} target="_blank" rel="noreferrer"
            className="flex h-full flex-col gap-4 border bg-card p-5 hover:border-primary focus-visible:outline-primary">
            <span className="flex justify-between font-mono text-xs uppercase tracking-wider">42 Intra · {o.kind}<ArrowUpRight size={18}/></span>
            <span className="break-words text-xl font-semibold leading-tight">{o.title}</span>
          </a>
        </li>)}
      </ul>
    </>}
  </>;
}
