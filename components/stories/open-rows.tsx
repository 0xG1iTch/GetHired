"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/** Rows that open in place. A link to one (#id) opens it with whatever hides it, and the open one is kept in the address, so Back returns to it. */
export function OpenRows({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), query = useSearchParams().toString();
  useEffect(() => {
    const rows = box.current!;
    const show = (hash: string) => {
      const target = document.getElementById(hash.slice(1));
      if (!target || !rows.contains(target)) return;
      for (let row = target.closest("details"); row; row = row.parentElement!.closest("details")) row.open = true;
      target.scrollIntoView();
    };
    const now = () => show(location.hash);
    // A Next link to a row on this page changes the address without a hashchange event.
    const click = (event: MouseEvent) => { const link = (event.target as Element).closest("a"); if (link?.hash && link.pathname === location.pathname) show(link.hash); };
    const keep = ({ target }: Event) => {
      const { id, open } = target as HTMLDetailsElement;
      if (id && open !== (location.hash === `#${id}`)) history.replaceState(null, "", open ? `#${id}` : location.pathname + location.search);
    };
    now();
    window.addEventListener("hashchange", now); document.addEventListener("click", click); rows.addEventListener("toggle", keep, true);
    return () => { window.removeEventListener("hashchange", now); document.removeEventListener("click", click); rows.removeEventListener("toggle", keep, true); };
  }, [query]);
  return <div ref={box}>{children}</div>;
}
