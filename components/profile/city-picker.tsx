"use client";
import { useId, useState } from "react";
import { X } from "lucide-react";
import { cities, cityKey, findCity, isAnywhere, mainCities, MAX_CITIES, onlyCities, regions } from "@/lib/cities";

const chip = "inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm";
/** Several cities, chosen by tap, search or whole region. Sends one field, separated by commas. None means anywhere, unless `empty` says what else it means. */
export function CityPicker({ initial, label = "Where can you work?", empty, name = "cities" }: { initial: readonly string[]; label?: string; empty?: string; name?: string }) {
  const id = useId();
  const [picked, setPicked] = useState<string[]>(onlyCities(initial)), [typed, setTyped] = useState("");
  const has = (city: string) => picked.some(p => cityKey(p) === cityKey(city));
  const set = (names: readonly string[], on: boolean) => setPicked(now => {
    const keys = new Set(names.map(cityKey)), rest = now.filter(p => !keys.has(cityKey(p)));
    return on ? [...rest, ...names].slice(0, MAX_CITIES) : rest;
  });
  const key = cityKey(typed), exact = findCity(typed);
  const matches = key ? cities.filter(city => cityKey(city).includes(key)).toSorted((a, b) => Number(cityKey(b).startsWith(key)) - Number(cityKey(a).startsWith(key))).slice(0, 8) : [];
  const anywhere = !empty && isAnywhere(typed), other = key.length > 1 && !matches.length && !isAnywhere(typed) ? typed.trim().replaceAll(",", " ") : "";
  const add = (city: string) => { set([city], true); setTyped(""); };
  const clear = () => { setPicked([]); setTyped(""); };
  const whole = regions.filter(([, all]) => all.every(has));
  const loose = picked.filter(city => !whole.some(([, all]) => all.some(c => cityKey(c) === cityKey(city))));
  const toggle = (text: string, on: boolean, change: () => void) => <button key={text} type="button" aria-pressed={on} onClick={change}
    className={`${chip} ${on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary"}`}>{text}</button>;
  return <fieldset className="grid min-w-0 gap-3">
    <legend className="mb-1 font-medium">{label}</legend>
    <input type="hidden" name={name} value={picked.join(", ")} />
    <div aria-live="polite" className="flex flex-wrap items-center gap-2 empty:hidden">
      {empty && !picked.length && <p>{empty}</p>}
      {whole.map(([region, all]) => <button key={region} type="button" className={`${chip} border-primary`} aria-label={`Remove the ${region} region`} onClick={() => set(all, false)}>{region}, all {all.length} cities<X size={14} aria-hidden="true" /></button>)}
      {loose.map(city => <button key={city} type="button" className={`${chip} border-primary`} aria-label={`Remove ${city}`} onClick={() => set([city], false)}>{city}<X size={14} aria-hidden="true" /></button>)}
      {picked.length > 1 && <button type="button" className="min-h-11 text-sm underline" onClick={clear}>Clear all</button>}
    </div>
    <div role="group" aria-label="Main cities" className="flex flex-wrap gap-2">{!empty && toggle("Anywhere in Morocco", !picked.length, clear)}{mainCities.map(city => toggle(city, has(city), () => set([city], !has(city))))}</div>
    <div>
      <label htmlFor={id} className="block text-sm">Another city</label>
      <input id={id} type="search" value={typed} maxLength={60} autoComplete="off" placeholder="Search all cities" className="mt-1 h-11 w-full max-w-md rounded-md border border-input bg-background px-3"
        onChange={e => setTyped(e.target.value)}
        onKeyDown={e => { if (e.key !== "Enter") return; e.preventDefault(); const pick = exact ?? matches[0] ?? other; if (anywhere) clear(); else if (pick) add(pick); }} />
      <div aria-live="polite" className="mt-2 flex flex-wrap gap-2 empty:hidden">{matches.map(city => <button key={city} type="button" className={chip} disabled={has(city)} onClick={() => add(city)}>{has(city) ? `${city}, added` : city}</button>)}
        {anywhere && <button type="button" className={chip} onClick={clear}>Anywhere in Morocco</button>}
        {other && <button type="button" className={`${chip} border-dashed`} onClick={() => add(other)}>Add “{other}”</button>}</div>
    </div>
    <details className="text-sm"><summary className="w-fit cursor-pointer py-2 underline">Choose a whole region</summary>
      <ul className="grid gap-x-6 pt-1 sm:grid-cols-2">{regions.map(([region, all]) => { const on = all.every(has); return <li key={region}>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={on} onChange={() => set(all, !on)} /><span>{region} <span className="text-muted-foreground">({all.slice(0, 3).join(", ")}{all.length > 3 && "…"})</span></span></label></li>; })}</ul></details>
  </fieldset>;
}
