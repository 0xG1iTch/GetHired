"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/landing/brand";
import { sections, settingsSections } from "@/components/shell/nav";

export default function Loading() {
  const path = usePathname();
  return <RouteLoader key={path} path={path}/>;
}

function RouteLoader({ path }: { path: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);
  const page = [...settingsSections, ...sections].find(([address]) => path === address)?.[1];
  const title = path === "/agent" ? "Your next move" : path === "/opportunities" ? "Opportunities" :
    path === "/opportunities/new" ? "New offer" : path.startsWith("/opportunities/") ? "Offer details" :
    page ?? "Your workspace";
  return <div className="route-loader">
    <div className="route-loader-body">
      <div className="route-loader-head" aria-hidden="true"><Brand/><span className="micro">Loading</span></div>
      <div className="route-loader-line" aria-hidden="true"/>
      <p role="status"><span className="sr-only">Loading </span>{title}<span aria-hidden="true">.</span></p>
      {slow && <p className="mt-5 text-sm text-muted-foreground" role="status">
        Taking longer than usual. <button className="min-h-11 underline underline-offset-4" onClick={() => location.reload()}>Reload page</button>
      </p>}
    </div>
  </div>;
}
