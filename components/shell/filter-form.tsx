"use client";
import { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** Search and filters that update the list in place: no button and no page reload. The server still does the filtering (CON-06). */
export function FilterForm({ action, values, className, children }: { action: string; values: Record<string, string>; className?: string; children: React.ReactNode }) {
  const router = useRouter(), form = useRef<HTMLFormElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, start] = useTransition();
  const applied = JSON.stringify(values);
  // "Clear", or the browser's back button, changed the filters: show them, but never touch the field someone is typing in.
  useEffect(() => {
    for (const [name, value] of Object.entries<string>(JSON.parse(applied))) {
      const field = form.current?.elements.namedItem(name);
      if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement) && field !== document.activeElement) field.value = value;
    }
  }, [applied]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = () => {
    clearTimeout(timer.current); timer.current = undefined;
    const filled = [...new FormData(form.current!)].filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== "");
    start(() => router.replace(`${action}${filled.length ? `?${new URLSearchParams(filled)}` : ""}`, { scroll: false }));
  };
  return <form ref={form} action={action} className={className} aria-busy={pending} onSubmit={(e) => { e.preventDefault(); apply(); }}
    onChange={(e) => { if (e.target instanceof HTMLSelectElement) return apply(); clearTimeout(timer.current); timer.current = setTimeout(apply, 300); }}
    // Leaving the field applies what is waiting, so a late search never undoes the link someone just tapped.
    onBlur={() => { if (timer.current) apply(); }}>
    {children}<noscript><button className="min-h-11 underline">Show</button></noscript>
  </form>;
}

/** Inside a filter link: marks it as chosen at once, before the new list arrives. */
export function Pending() {
  return useLinkStatus().pending ? <span data-pending hidden /> : null;
}
