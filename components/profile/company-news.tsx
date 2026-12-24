"use client";
import { useActionState } from "react";
import Link from "next/link";
import { seenNews } from "@/app/(app)/applications/actions";
import type { NewsLine } from "@/services/company-news";
import { DemoMark } from "@/components/ui/marks";
import "./company-news.css";

/** What is new at the companies whose offers the student tracks (UX-89). Nothing new: nothing on the page. */
export function CompanyNews({ news }: { news: NewsLine[] }) {
  const [message, submit, busy] = useActionState(seenNews, "");
  if (!news.length) return null;
  return <section className="company-news" aria-labelledby="company-news">
    <header><h2 id="company-news">New at companies you follow</h2>
      <form action={submit}><input type="hidden" name="seen" value={JSON.stringify(news.map(({ companyId, at }) => ({ companyId, at })))} />
      <button disabled={busy}>{busy ? "Saving…" : "Mark as seen"}</button><span role="alert">{message}</span></form></header>
    <ul>{news.map(({ companyId, company, isFictional, links }) => <li key={companyId}><b>{isFictional && <DemoMark />}{company}</b>
      {links.map(({ label, href }) => <Link key={href} href={href}>{label}</Link>)}</li>)}</ul>
  </section>;
}
