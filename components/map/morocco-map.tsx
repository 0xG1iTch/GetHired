"use client";
import Link from "next/link";
import { Minus, Plus, Scan } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CompanyLogo } from "@/components/companies/logo";
import { cityPoints, LAND, LEVELS, MAP, net } from "@/lib/morocco";
import { joinCities } from "@/lib/offer-map";
import "./map.css";

export type MapOffer = { id: string; title: string; company: string; type: string; city: string; sure: boolean; note: string | null };
const kinds = [["", "All"], ["internship", "Internships"], ["job", "Jobs"]] as const;
const MOST = 12, FIRST = 6, offers = (n: number) => `${n} live ${n === 1 ? "offer" : "offers"}`;
type View = { x: number; y: number; k: number };
const whole: View = { x: 0, y: 0, k: 1 };
/** Never lets the map leave its frame, with a little sky around it once it is near. */
const kept = ({ x, y, k }: View): View => { const z = Math.min(MOST, Math.max(1, k)), sky = Math.min(60, (z - 1) * 60); return { k: z, x: Math.min(sky, Math.max(MAP.width * (1 - z) - sky, x)), y: Math.min(sky, Math.max(MAP.height * (1 - z) - sky, y)) }; };
const zoomed = (v: View, by: number, at: readonly [number, number] = [MAP.width / 2, MAP.height / 2]): View => { const k = Math.min(MOST, Math.max(1, v.k * by)), r = k / v.k; return kept({ k, x: at[0] - (at[0] - v.x) * r, y: at[1] - (at[1] - v.y) * r }); };

/** The view that holds these cities, with room for their names. */
const around = (names: string[]): View => { if (!names.length) return whole; const xs = names.map((n) => cityPoints[n][0]), ys = names.map((n) => cityPoints[n][1]), [left, right, up, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(3.4, MAP.width / (right - left + 72), MAP.height / (low - up + 70)); return kept({ k, x: MAP.width / 2 - ((left + right) / 2) * k, y: MAP.height / 2 - ((up + low) / 2 + 8) * k }); };
/** A link bends a little, so it reads as a route of light and not as a border. */
const bend = (a: string, b: string) => { const [ax, ay] = cityPoints[a], [bx, by] = cityPoints[b], side = bx >= ax ? 1 : -1; return `M${ax} ${ay}Q${(ax + bx) / 2 + (by - ay) * 0.22 * side} ${(ay + by) / 2 - (bx - ax) * 0.22 * side} ${bx} ${by}`; };

/** UX-97. The net, the cities with live offers, and the offers of the chosen one. Everything on the drawing is also a button in the list of cities. */
export function MoroccoMap({ all, logos, start }: { all: MapOffer[]; logos: Record<string, string | null>; start: string | null }) {
  const [kind, setKind] = useState(""), [view, setView] = useState(whole), [picked, setPicked] = useState(start), [moving, setMoving] = useState(false), [near, setNear] = useState<string | null>(null), [frame, setFrame] = useState<{ width: number; height: number }>(MAP);
  const unit = Math.max(MAP.width / frame.width, MAP.height / frame.height);
  const svg = useRef<SVGSVGElement>(null), lamp = useRef<SVGCircleElement>(null), touches = useRef(new Map<number, readonly [number, number]>()), moved = useRef(false);
  const shown = useMemo(() => all.filter((o) => !kind || o.type === kind), [all, kind]);
  const cities = useMemo(() => [...Map.groupBy(shown, (o) => o.city)].map(([name, list]) => ({ name, list, at: cityPoints[name] })).toSorted((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name)), [shown]);
  const lines = useMemo(() => joinCities(cities.map((c) => c.name)), [cities]);
  const city = cities.find((c) => c.name === picked) ?? cities[0], top = cities[0]?.list.length ?? 1;
  const size = (n: number) => 5 + 11 * Math.sqrt(n / top), home = useMemo(() => around([...new Set(all.map((o) => o.city))]), [all]), scale = unit / view.k; // cities and names are drawn in screen pixels, whatever the frame and the zoom
  const layers = useMemo(() => net(cities.map((c) => [...c.at, 24 + 46 * Math.sqrt(c.list.length / top)] as const)), [cities, top]);
  const every = useMemo(() => layers.join(""), [layers]), sparks = useMemo(() => [...layers.join("").matchAll(/M([\d.]+) ([\d.]+)/g)].filter((_, i) => i % 131 === 7).map((m) => [m[1], m[2]]), [layers]);
  // The light follows the pointer or the finger. It moves the lamp directly, so the map isn't drawn again at every step.
  const light = (e: React.PointerEvent) => { const at = point(e), l = lamp.current; if (!l) return; l.setAttribute("cx", String((at[0] - view.x) / view.k)); l.setAttribute("cy", String((at[1] - view.y) / view.k)); svg.current!.dataset.lamp = "on"; };
  const dim = () => { delete svg.current!.dataset.lamp; };
  // Once it is on screen: opens on all of Morocco, then goes to the cities that hire.
  useEffect(() => {
    let go: ReturnType<typeof setTimeout> | undefined;
    const box = svg.current!.parentElement!, seen = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) return; seen.disconnect(); box.dataset.seen = "";
      go = setTimeout(() => setView((v) => (v === whole ? home : v)), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900); }, { threshold: 0.2 });
    seen.observe(box);
    return () => { seen.disconnect(); clearTimeout(go); };
  }, [home]);
  // A name is written only where it has room at this zoom, the busiest city first: on the right of its circle, else on the left, above or below. Never cut by the frame, never on the total.
  const named = useMemo(() => { const small = frame.width < 380, taken = [small ? [0, 0, 230, 52] : [0, 0, 115, 100]], names = new Map<string, { x: number; y: number; anchor: "start" | "end" | "middle" }>(), left = (frame.width - MAP.width / unit) / 2, up = (frame.height - MAP.height / unit) / 2;
    const spots = cities.map((c) => ({ name: c.name, n: c.list.length, x: (c.at[0] * view.k + view.x) / unit + left, y: (c.at[1] * view.k + view.y) / unit + up, r: 5 + 11 * Math.sqrt(c.list.length / top) }));
    const beside = (s: { x: number; y: number; r: number }, own: string) => { const me = spots.find((o) => o.name === own)!; return Math.hypot(s.x - me.x, s.y - me.y) < me.r + 4; }; // a small city under a big one
    const free = (box: number[], own: string) => box[0] >= 4 && box[2] <= frame.width - 4 && taken.every((t) => box[2] < t[0] || box[0] > t[2] || box[3] < t[1] || box[1] > t[3]) && spots.every((s) => s.name === own || beside(s, own) || box[2] < s.x - s.r || box[0] > s.x + s.r || box[3] < s.y - s.r || box[1] > s.y + s.r);
    const first = (n: string) => Number(n === near) * 2 + Number(n === city?.name);
    for (const s of spots.toSorted((a, b) => first(b.name) - first(a.name))) { if (!first(s.name) && spots.some((o) => o.n > s.n && beside(o, s.name))) continue; // its name shows when it is chosen or pointed at
      const long = 6 + (s.name.length + 1 + String(s.n).length) * 8.4;
      const inside = Math.max(0, 6 - (s.x - long / 2)) - Math.max(0, s.x + long / 2 - frame.width + 6);
      for (const [x, y, anchor] of [[s.r + 6, 5, "start"], [-s.r - 6, 5, "end"], [inside, -s.r - 7, "middle"], [inside, s.r + 18, "middle"]] as const) { const from = s.x + x - (anchor === "end" ? long : anchor === "middle" ? long / 2 : 0), box = [from, s.y + y - 14, from + long, s.y + y + 4];
        if (free(box, s.name)) { taken.push(box); names.set(s.name, { x, y, anchor }); break; } } }
    return names; }, [cities, city?.name, near, top, frame, unit, view]);
  const pick = (name: string) => { setPicked(name); const [x, y] = cityPoints[name], k = Math.max(view.k, 4); setView(kept({ k, x: MAP.width / 2 - x * k, y: MAP.height / 2 - y * k })); };
  const point = (e: { clientX: number; clientY: number }) => { const box = svg.current!.getBoundingClientRect(), per = Math.max(MAP.width / box.width, MAP.height / box.height); return [(e.clientX - box.left - (box.width - MAP.width / per) / 2) * per, (e.clientY - box.top - (box.height - MAP.height / per) / 2) * per] as const; };

  useLayoutEffect(() => { const box = svg.current!, measure = () => { const { width, height } = box.getBoundingClientRect(); if (width && height) setFrame({ width, height }); }, watch = new ResizeObserver(measure);
    measure(); watch.observe(box); return () => watch.disconnect(); }, []);
  // A plain wheel keeps scrolling the page. Pinching, or Ctrl with the wheel, zooms.
  useEffect(() => { const box = svg.current!.parentElement!, wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const at = point(e); setView((v) => zoomed(v, Math.exp(-e.deltaY / 180), at)); };
    // One finger up or down keeps scrolling the page. Two fingers move and zoom the map.
    const two = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    box.addEventListener("wheel", wheel, { passive: false }); box.addEventListener("touchmove", two, { passive: false }); return () => { box.removeEventListener("wheel", wheel); box.removeEventListener("touchmove", two); }; }, []);
  const down = (e: React.PointerEvent) => { touches.current.set(e.pointerId, point(e)); moved.current = false; };
  const move = (e: React.PointerEvent) => {
    const from = touches.current.get(e.pointerId); if (!from) return;
    const to = point(e), other = [...touches.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!moved.current && Math.hypot(to[0] - from[0], to[1] - from[1]) < 4) return; // a tap that trembles
    if (!moved.current) { moved.current = true; setMoving(true); svg.current!.setPointerCapture(e.pointerId); }
    touches.current.set(e.pointerId, to);
    if (other) { const by = Math.hypot(to[0] - other[0], to[1] - other[1]) / Math.max(1, Math.hypot(from[0] - other[0], from[1] - other[1])); setView((v) => { const z = zoomed(v, by, [(to[0] + other[0]) / 2, (to[1] + other[1]) / 2]); return kept({ ...z, x: z.x + (to[0] - from[0]) / 2, y: z.y + (to[1] - from[1]) / 2 }); }); }
    else setView((v) => kept({ ...v, x: v.x + to[0] - from[0], y: e.pointerType === "touch" ? v.y : v.y + to[1] - from[1] })); // up and down with one finger is the page's
  };
  const up = (e: React.PointerEvent) => { touches.current.delete(e.pointerId); if (!touches.current.size) setMoving(false); };

  const row = (o: MapOffer) => <li key={o.id}><CompanyLogo name={o.company} logo={logos[o.company]} size="sm" /><div><Link href={`/opportunities/${encodeURIComponent(o.id)}`}>{o.title}</Link><small>{o.company} · {o.type}</small>{o.note && <small className="map-note">{o.note}</small>}</div></li>;
  return <div className="map-place">
    <div className="filters" role="group" aria-label="Type of offer">{kinds.map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>{label}<small>{id ? all.filter((o) => o.type === id).length : all.length}</small></button>)}</div>
    <div className="map-desk">
      <div className="map-frame">
        <svg ref={svg} viewBox={`0 0 ${MAP.width} ${MAP.height}`} role="group" preserveAspectRatio="xMidYMid meet" aria-label="Map of Morocco with the live offers of each city" data-near={view.k > home.k + 0.01 || undefined} data-moving={moving || undefined}
          onPointerDown={(e) => { down(e); light(e); }} onPointerMove={(e) => { light(e); move(e); }} onPointerUp={(e) => { up(e); if (e.pointerType !== "mouse") dim(); }} onPointerCancel={(e) => { up(e); dim(); }} onPointerLeave={dim} onDoubleClick={(e) => setView(zoomed(view, 2, point(e)))}>
          <defs><linearGradient id="map-ground" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38302b" /><stop offset="1" stopColor="#211f1d" /></linearGradient>
            <radialGradient id="map-halo"><stop offset="0" stopColor="#ffb48f" stopOpacity=".85" /><stop offset=".35" stopColor="#f15534" stopOpacity=".42" /><stop offset="1" stopColor="#f15534" stopOpacity="0" /></radialGradient>
            <radialGradient id="map-beam"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
            <mask id="map-lamp" maskUnits="userSpaceOnUse" x="0" y="0" width={MAP.width} height={MAP.height}><circle ref={lamp} r={95 * scale} fill="url(#map-beam)" /></mask></defs>
          <g className="map-world" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})`, "--px": scale } as React.CSSProperties}>
            <path className="map-land" d={LAND} />
            {layers.map((d, i) => <path key={i} className="map-net" data-lit={i < LEVELS ? i : undefined} d={d} />)}
            <path className="map-beam" d={every} mask="url(#map-lamp)" />
            {sparks.map(([x, y], i) => <circle key={`${x} ${y}`} className="map-spark" cx={x} cy={y} r={1.7 * scale} style={{ animationDelay: `${(i * 0.83) % 5}s` }} />)}
            {lines.map(([a, b], i) => <g key={`${a} ${b}`} data-on={[a, b].includes(near ?? "") || undefined}><path className="map-link" d={bend(a, b)} /><path className="map-light" d={bend(a, b)} pathLength={100} style={{ animationDelay: `${i * -0.7}s` }} /></g>)}
            {cities.map((c) => <g key={c.name} transform={`translate(${c.at[0]} ${c.at[1]})`}><g className="map-glow" data-on={near === c.name || undefined} style={{ transform: `scale(${scale})` }}><circle className="map-halo" r={size(c.list.length) * 3} /><circle className="map-pulse" r={size(c.list.length)} style={{ animationDelay: `${(c.name.length % 5) * 0.4}s` }} /></g></g>)}
            {cities.toReversed().map((c) => { const r = size(c.list.length); return <g key={c.name} transform={`translate(${c.at[0]} ${c.at[1]})`}><g className="map-city" style={{ transform: `scale(${scale})` }} role="button" tabIndex={0} data-on={near === c.name || undefined} onPointerEnter={() => setNear(c.name)} onPointerLeave={() => setNear(null)} onFocus={() => setNear(c.name)} onBlur={() => setNear(null)} aria-pressed={c === city} aria-label={`${c.name}, ${offers(c.list.length)}`}
              onClick={() => { if (!moved.current) pick(c.name); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(c.name); } }}>
              <circle className="map-touch" r={Math.max(r, 16)} /><circle className="map-dot" r={r} /><circle className="map-core" r={r * 0.38} />
              {named.has(c.name) && <text x={named.get(c.name)!.x} y={named.get(c.name)!.y} textAnchor={named.get(c.name)!.anchor}>{c.name} <tspan>{c.list.length}</tspan></text>}</g></g>; })}
          </g>
        </svg>
        <p className="map-sum"><b>{shown.length}</b> live {shown.length === 1 ? "offer" : "offers"} <br />in {cities.length} {cities.length === 1 ? "city" : "cities"}</p>
        <nav className="map-names" aria-label="Cities with live offers">{cities.map((c) => <button key={c.name} type="button" aria-pressed={c === city} onPointerEnter={() => setNear(c.name)} onPointerLeave={() => setNear(null)} onClick={() => pick(c.name)}>{c.name}<small>{c.list.length}</small></button>)}</nav>
        <div className="map-tools"><button type="button" aria-label="Zoom in" onClick={() => setView(zoomed(view, 1.7))} disabled={view.k >= MOST}><Plus size={18} /></button><button type="button" aria-label="Zoom out" onClick={() => setView(zoomed(view, 1 / 1.7))} disabled={view.k <= 1}><Minus size={18} /></button><button type="button" aria-label="See all of Morocco" onClick={() => setView(whole)} disabled={view.k <= 1}><Scan size={18} /></button></div>
      </div>
      <section className="map-list" aria-labelledby="map-city" aria-live="polite">
        {city ? <><h2 id="map-city">{city.name}</h2><p>{offers(city.list.length)}{city.list.some((o) => !o.sure) && `, ${city.list.filter((o) => !o.sure).length} without a city of their own`}</p>
          <ul key={city.name + kind}>{city.list.slice(0, FIRST).map(row)}</ul>
          {city.list.length > FIRST && <details key={`${city.name}${kind} rest`} className="more"><summary>Show {city.list.length - FIRST} more</summary><ul>{city.list.slice(FIRST).map(row)}</ul></details>}</> : <h2 id="map-city">No live offer of this type right now</h2>}
      </section>
    </div>
  </div>;
}
