"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Back on this tab: load the page again, so a story withdrawn or reported meanwhile disappears (UX-E11). */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);
  return null;
}
