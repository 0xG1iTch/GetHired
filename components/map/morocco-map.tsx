"use client";
import Link from "next/link";
import { Minus, Plus, Scan } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CompanyLogo } from "@/components/companies/logo";
import { cityPoints, MAP } from "@/lib/morocco";
import { joinCities } from "@/lib/offer-map";
import "./map.css";

export type MapOffer = { id: string; title: string; company: string; type: string; city: string; sure: boolean; note: string | null };
const kinds = [["", "All"], ["internship", "Internships"], ["job", "Jobs"]] as const;
const MOST = 9, FIRST = 6, offers = (n: number) => `${n} live ${n === 1 ? "offer" : "offers"}`;
type View = { x: number; y: number; k: number };
const whole: View = { x: 0, y: 0, k: 1 };
/** Never lets the map leave its frame. */
const kept = ({ x, y, k }: View): View => { const z = Math.min(MOST, Math.max(1, k)); return { k: z, x: Math.min(0, Math.max(MAP.width * (1 - z), x)), y: Math.min(0, Math.max(MAP.height * (1 - z), y)) }; };
const zoomed = (v: View, by: number, at: readonly [number, number] = [MAP.width / 2, MAP.height / 2]): View => { const k = Math.min(MOST, Math.max(1, v.k * by)), r = k / v.k; return kept({ k, x: at[0] - (at[0] - v.x) * r, y: at[1] - (at[1] - v.y) * r }); };

/** UX-97. The net, the cities with live offers, and the offers of the chosen one. Everything on the drawing is also a button in the list of cities. */
export function MoroccoMap({ all, logos, net, start }: { all: MapOffer[]; logos: Record<string, string | null>; net: { threads: string; knots: string }; start: string | null }) {
  const [kind, setKind] = useState(""), [view, setView] = useState(whole), [picked, setPicked] = useState(start), [moving, setMoving] = useState(false), [unit, setUnit] = useState(1);
  const svg = useRef<SVGSVGElement>(null), touches = useRef(new Map<number, readonly [number, number]>()), moved = useRef(false);
  const shown = useMemo(() => all.filter((o) => !kind || o.type === kind), [all, kind]);
  const cities = useMemo(() => [...Map.groupBy(shown, (o) => o.city)].map(([name, list]) => ({ name, list, at: cityPoints[name] })).toSorted((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name)), [shown]);
  const lines = useMemo(() => joinCities(cities.map((c) => c.name)), [cities]);
  const city = cities.find((c) => c.name === picked) ?? cities[0], top = cities[0]?.list.length ?? 1;
  const size = (n: number) => 5 + 11 * Math.sqrt(n / top), scale = unit / view.k; // cities and names are drawn in screen pixels, whatever the frame and the zoom
  // A name is written only where it has room at this zoom, the busiest city first: on the right of its circle, else on the left, else above.
  const named = useMemo(() => { const taken: number[][] = [], names = new Map<string, "start" | "end" | "middle">(), wide = MAP.width / scale;
    const spots = cities.map((c) => ({ name: c.name, n: c.list.length, x: c.at[0] / scale, y: c.at[1] / scale, r: 5 + 11 * Math.sqrt(c.list.length / top) }));
    const free = (box: number[], own: string) => box[0] >= 0 && box[2] <= wide && taken.every((t) => box[2] < t[0] || box[0] > t[2] || box[3] < t[1] || box[1] > t[3]) && spots.every((s) => s.name === own || box[2] < s.x - s.r || box[0] > s.x + s.r || box[3] < s.y - s.r || box[1] > s.y + s.r);
    for (const s of spots.toSorted((a, b) => Number(b.name === city?.name) - Number(a.name === city?.name))) { const long = 6 + (s.name.length + 1 + String(s.n).length) * 8.4;
      for (const side of ["start", "end", "middle"] as const) { const box = side === "middle" ? [s.x - long / 2, s.y - s.r - 22, s.x + long / 2, s.y - s.r - 3] : side === "start" ? [s.x + s.r, s.y - 9, s.x + s.r + long, s.y + 9] : [s.x - s.r - long, s.y - 9, s.x - s.r, s.y + 9];
        if (free(box, s.name)) { taken.push(box); names.set(s.name, side); break; } } }
    return names; }, [cities, city?.name, top, scale]);
  const pick = (name: string, go = true) => { setPicked(name); if (go) { const [x, y] = cityPoints[name], k = Math.max(view.k, 3.2); setView(kept({ k, x: MAP.width / 2 - x * k, y: MAP.height / 2 - y * k })); } };
  const point = (e: { clientX: number; clientY: number }) => { const box = svg.current!.getBoundingClientRect(), per = Math.max(MAP.width / box.width, MAP.height / box.height); return [(e.clientX - box.left - (box.width - MAP.width / per) / 2) * per, (e.clientY - box.top - (box.height - MAP.height / per) / 2) * per] as const; };

  useLayoutEffect(() => { const box = svg.current!, measure = () => { const { width, height } = box.getBoundingClientRect(); if (width && height) setUnit(Math.max(MAP.width / width, MAP.height / height)); }, watch = new ResizeObserver(measure);
    measure(); watch.observe(box); return () => watch.disconnect(); }, []);
  // A plain wheel keeps scrolling the page. Pinching, or Ctrl with the wheel, zooms.
  useEffect(() => { const box = svg.current!.parentElement!, wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const at = point(e); setView((v) => zoomed(v, Math.exp(-e.deltaY / 180), at)); };
    box.addEventListener("wheel", wheel, { passive: false }); return () => box.removeEventListener("wheel", wheel); }, []);
  const down = (e: React.PointerEvent) => { touches.current.set(e.pointerId, point(e)); moved.current = false; };
  const move = (e: React.PointerEvent) => {
    const from = touches.current.get(e.pointerId); if (!from) return;
    const to = point(e), other = [...touches.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!moved.current && Math.hypot(to[0] - from[0], to[1] - from[1]) < 4) return; // a tap that trembles
    if (!moved.current) { moved.current = true; setMoving(true); svg.current!.setPointerCapture(e.pointerId); }
    touches.current.set(e.pointerId, to);
    if (other) { const by = Math.hypot(to[0] - other[0], to[1] - other[1]) / Math.max(1, Math.hypot(from[0] - other[0], from[1] - other[1])); setView((v) => zoomed(v, by, [(to[0] + other[0]) / 2, (to[1] + other[1]) / 2])); }
    else setView((v) => kept({ ...v, x: v.x + to[0] - from[0], y: v.y + to[1] - from[1] }));
  };
  const up = (e: React.PointerEvent) => { touches.current.delete(e.pointerId); if (!touches.current.size) setMoving(false); };

  const row = (o: MapOffer) => <li key={o.id}><CompanyLogo name={o.company} logo={logos[o.company]} size="sm" /><div><Link href={`/opportunities/${encodeURIComponent(o.id)}`}>{o.title}</Link><small>{o.company} · {o.type}</small>{o.note && <small className="map-note">{o.note}</small>}</div></li>;
  return <div className="map-place">
    <div className="filters" role="group" aria-label="Type of offer">{kinds.map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{label}<small>{id ? all.filter((o) => o.type === id).length : all.length}</small></button>)}</div>
    <div className="map-desk">
      <div className="map-frame">
        <svg ref={svg} viewBox={`0 0 ${MAP.width} ${MAP.height}`} role="group" aria-label="Map of Morocco with the live offers of each city" data-near={view.k > 1 || undefined} data-moving={moving || undefined}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={(e) => setView(zoomed(view, 2, point(e)))}>
          <g className="map-world" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})` }}>
            <path className="map-threads" d={net.threads} pathLength={1} /><path className="map-knots" d={net.knots} />
            {lines.map(([a, b]) => <line key={`${a} ${b}`} className="map-line" x1={cityPoints[a][0]} y1={cityPoints[a][1]} x2={cityPoints[b][0]} y2={cityPoints[b][1]} />)}
            {cities.toReversed().map((c) => { const r = size(c.list.length); return <g key={c.name} transform={`translate(${c.at[0]} ${c.at[1]})`}><g className="map-city" style={{ transform: `scale(${scale})` }} role="button" tabIndex={0} aria-pressed={c === city} aria-label={`${c.name}, ${offers(c.list.length)}`}
              onClick={() => { if (!moved.current) pick(c.name); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(c.name); } }}>
              <circle className="map-touch" r={Math.max(r, 16)} /><circle className="map-pulse" r={r} style={{ animationDelay: `${(c.name.length % 5) * 0.4}s` }} /><circle className="map-dot" r={r} />
              {named.has(c.name) && <text x={{ start: r + 6, end: -r - 6, middle: 0 }[named.get(c.name)!]} y={named.get(c.name) === "middle" ? -r - 7 : 5} textAnchor={named.get(c.name)}>{c.name} <tspan>{c.list.length}</tspan></text>}</g></g>; })}
          </g>
        </svg>
        <div className="map-tools"><button type="button" aria-label="Zoom in" onClick={() => setView(zoomed(view, 1.7))} disabled={view.k >= MOST}><Plus size={18} /></button><button type="button" aria-label="Zoom out" onClick={() => setView(zoomed(view, 1 / 1.7))} disabled={view.k <= 1}><Minus size={18} /></button><button type="button" aria-label="See all of Morocco" onClick={() => setView(whole)} disabled={view.k <= 1}><Scan size={18} /></button></div>
      </div>
      <section className="map-list" aria-labelledby="map-city" aria-live="polite">
        {city ? <><h2 id="map-city">{city.name}</h2><p>{offers(city.list.length)}{city.list.some((o) => !o.sure) && `, ${city.list.filter((o) => !o.sure).length} without a city of their own`}</p>
          <ul key={city.name + kind}>{city.list.slice(0, FIRST).map(row)}</ul>
          {city.list.length > FIRST && <details key={`${city.name}${kind} rest`} className="more"><summary>Show {city.list.length - FIRST} more</summary><ul>{city.list.slice(FIRST).map(row)}</ul></details>}</> : <h2 id="map-city">No live offer of this type right now</h2>}
      </section>
    </div>
    <nav className="filters map-names" aria-label="Cities with live offers">{cities.map((c) => <button key={c.name} type="button" aria-pressed={c === city} onClick={() => pick(c.name)}>{c.name}<small>{c.list.length}</small></button>)}</nav>
  </div>;
}
