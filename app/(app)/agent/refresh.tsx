"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RefreshBriefing() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button className="flex items-center gap-2 text-sm" disabled={pending}
    onClick={() => start(() => router.refresh())}>
    <RefreshCw size={14} aria-hidden="true" />
    <span aria-live="polite">{pending ? "Checking…" : "Refresh"}</span>
  </button>;
}
