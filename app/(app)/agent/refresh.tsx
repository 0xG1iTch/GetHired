"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RefreshBriefing() {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && !document.querySelector(".decision, #mission-setup, .agent-thread [aria-busy=true]")) {
        start(() => router.refresh());
      }
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 5 * 60_000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, [router]);
  return <button className="flex items-center gap-2 text-sm" disabled={pending}
    onClick={() => start(() => router.refresh())}>
    <RefreshCw size={16} aria-hidden="true" />
    <span aria-live="polite">{pending ? "Checking…" : "Refresh"}</span>
  </button>;
}
