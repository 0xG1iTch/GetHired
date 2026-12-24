"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

const found = (school: string, company: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${school.trim() || "1337"} ${company}`)}`;
/** Finds people from the same school on LinkedIn, in the student's own account. We hold no name and no contact. */
export function ReachOut({ company, writeHref, tellHref }: { company: string; writeHref: string; tellHref: string }) {
  const [school, setSchool] = useState("1337");
  return <details className="mt-5 border-t pt-4"><summary className="w-fit cursor-pointer py-1 font-medium underline underline-offset-4">Talk to someone who works there</summary>
    <ol className="steps">
      <li><strong>Find them on LinkedIn</strong><span>People whose profile names both your school and {company}. Look for someone in the kind of work you want.</span>
        <span className="mt-2 flex flex-wrap items-end gap-3"><label className="text-sm">School<input value={school} maxLength={60} onChange={(e) => setSchool(e.target.value)} className="mt-1 block h-11 w-40 rounded-md border bg-background px-3 text-foreground" /></label>
          <Button asChild className="h-11 px-5"><a href={found(school, company)} target="_blank" rel="noreferrer">Search <ExternalLink size={16} aria-hidden="true" /></a></Button></span></li>
      <li><strong>Send a short first message</strong><span>Ask one precise question. Don&apos;t ask for a job in the first message. <a href={writeHref} className="underline underline-offset-4">A message is ready for you</a>.</span></li>
      <li><strong>Write down what they say</strong><span><a href={tellHref} className="underline underline-offset-4">Keep it as a private story</a>, and reread it before you apply.</span></li>
    </ol>
  </details>;
}
