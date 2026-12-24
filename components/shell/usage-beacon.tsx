"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { onceKey, pageOf } from "@/lib/usage";

/** What this browser already did today stays here, so we can count people without knowing them. */
function first(key: string): boolean {
  try {
    const day = new Date().toDateString(), kept = JSON.parse(localStorage.getItem("gh-day") ?? "{}") as { day?: string; seen?: string[] }, seen = kept.day === day ? kept.seen ?? [] : [];
    if (seen.includes(key)) return false;
    localStorage.setItem("gh-day", JSON.stringify({ day, seen: [...seen, key].slice(-300) }));
    return true;
  } catch { return false; }
}
const asked = () => navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
const send = (use: object) => { if (!asked()) navigator.sendBeacon("/api/use", JSON.stringify(use)); };

/** UX-95: counts pages and the few buttons marked data-use. A browser that asks not to be tracked sends nothing. */
export function UsageBeacon() {
  const path = usePathname(), query = useSearchParams().toString().slice(0, 400);
  useEffect(() => {
    const page = pageOf(path);
    if (!page) return;
    const open = page === "/companies/*" || page === "/opportunities/*" ? path : page; // which company or offer, never which student
    const once = onceKey(page, open, query);
    const timer = setTimeout(() => send({ path: open, query, first: [first("day"), first(page), !!once && first(once)] }), 800); // a page only passed through isn't a visit
    return () => clearTimeout(timer);
  }, [path, query]);
  useEffect(() => {
    const act = (action?: string) => { if (action) send({ action, first: first(`do ${action}`) }); };
    const click = (e: MouseEvent) => act((e.target as Element).closest?.<HTMLElement>("a[data-use],button[data-use]")?.dataset.use), submit = (e: SubmitEvent) => act((e.target as HTMLElement).dataset.use);
    document.addEventListener("click", click, true); document.addEventListener("submit", submit, true);
    return () => { document.removeEventListener("click", click, true); document.removeEventListener("submit", submit, true); };
  }, []);
  return null;
}
