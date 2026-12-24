"use client";
import { useEffect, useRef, useState } from "react";

export type PageTab = { id: string; title: string; count?: number; body: React.ReactNode };
/** A page in a few named parts, one at a time. Every part stays in the page, so a link to something inside one opens it first. */
export function PageTabs({ label, tabs }: { label: string; tabs: PageTab[] }) {
  const [{ open, goal }, setView] = useState<{ open: string; goal: string | null }>({ open: tabs[0].id, goal: null }), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = (hash: string) => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1))), part = target?.closest<HTMLElement>("[data-part]")?.dataset.part;
      if (part && box.current?.contains(target)) setView({ open: part, goal: target!.id });
    };
    const now = () => show(location.hash);
    const click = (event: MouseEvent) => { const link = (event.target as Element).closest("a"); if (link?.hash && link.pathname === location.pathname) show(link.hash); };
    const first = requestAnimationFrame(now);
    window.addEventListener("hashchange", now); document.addEventListener("click", click);
    return () => { cancelAnimationFrame(first); window.removeEventListener("hashchange", now); document.removeEventListener("click", click); };
  }, []);
  useEffect(() => { if (goal) document.getElementById(goal)?.scrollIntoView(); }, [open, goal]);
  return <div className="page-tabs" ref={box}>
    <nav className="tabs" aria-label={label}>{tabs.map((tab) => <button key={tab.id} type="button" aria-current={tab.id === open ? "page" : undefined} onClick={() => setView({ open: tab.id, goal: null })}>{tab.title}{tab.count !== undefined && <small>{tab.count}</small>}</button>)}</nav>
    {tabs.map((tab) => <div key={tab.id} data-part={tab.id} hidden={tab.id !== open} className="page-part">{tab.body}</div>)}
  </div>;
}
