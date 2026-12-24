// "Back" returns to the page the student came from, with its filters and scroll position, not to a fixed list.
"use client";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { sections, settingsSections } from "./nav";

const KEY = "gh-trail";
const listeners = new Set<() => void>();
let pages: string[] | null = null; // the in-app pages of this tab, oldest first
let popped: string | null = null; // set when the browser moved back or forward
let opened = 0; // pages opened since the last full load: only those are safe for history.go()
let depth = 0; // history.length when the current page opened; links to a section on it add entries

const pathOf = (url: string) => url.split("?")[0];
function read(): string[] {
  if (!pages) try { pages = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as string[]; } catch { pages = []; }
  return pages;
}
function save(next: string[]) {
  pages = next.slice(-20);
  try { sessionStorage.setItem(KEY, JSON.stringify(pages)); } catch { /* private mode: the trail lives in memory */ }
  listeners.forEach((tell) => tell());
}
function subscribe(tell: () => void) { listeners.add(tell); return () => { listeners.delete(tell); }; }

function Track() {
  const path = usePathname(), query = useSearchParams().toString();
  useEffect(() => {
    const onPop = () => { popped = location.pathname; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    const url = path + (query && `?${query}`), trail = read();
    const last = trail.at(-1), before = trail.at(-2);
    if (last && pathOf(last) === path) { if (last !== url) save([...trail.slice(0, -1), url]); return; } // a filter, not a new page
    if (last?.startsWith("/opportunities/new") && url.includes("offer=")) { save([...trail.slice(0, -1), url]); popped = null; return; } // the sent form was replaced
    if (popped === path && before && pathOf(before) === path) { opened = Math.max(0, opened - 1); save(trail.slice(0, -1)); }
    else { if (trail.length) opened++; save([...trail, url]); }
    popped = null;
    depth = history.length;
  }, [path, query]);
  return null;
}
export function Trail() { return <Suspense><Track /></Suspense>; }

function nameOf(url: string): string {
  if (url.startsWith("/opportunities/new")) return "Add an offer";
  if (/^\/opportunities\/./.test(url)) return "the offer";
  if (/^\/companies\/./.test(url)) return "the company";
  if (url.includes("scope=demo")) return "Demo listings";
  if (url.includes("scope=42")) return "42 network";
  if (url.includes("scope=mine")) return "Added by me";
  const setting = settingsSections.find(([href]) => pathOf(url) === href || (href !== "/settings" && url.startsWith(href + "/")));
  if (setting) return setting[1];
  return sections.find(([href]) => pathOf(url) === href || url.startsWith(`${href}/`))?.[1] ?? "the last page";
}

/** `href` and `label` are used when the page was opened directly, for example from a shared link. */
export function BackLink({ href, label }: { href: string; label: string }) {
  const path = usePathname(), router = useRouter();
  const from = useSyncExternalStore(subscribe, () => {
    const trail = read();
    return (trail.length && pathOf(trail.at(-1)!) === path ? trail.at(-2) : trail.at(-1)) ?? null;
  }, () => null);
  return (
    <div className="back-bar"><Link href={from ?? href} className="back-link" onClick={(e) => {
      if (!from || !opened || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const extra = Math.max(0, history.length - depth);
      if (extra) history.go(-1 - extra); else router.back();
    }}><ArrowLeft size={16} aria-hidden="true" />Back to {from ? nameOf(from) : label}</Link></div>
  );
}
