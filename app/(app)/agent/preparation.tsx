"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { practiceAction } from "./actions";
import { letter } from "@/lib/apply";
import { skillLabel } from "@/lib/skills";
import { inquiry } from "@/lib/opportunity-advice";
import type { Offer } from "./offers";

export function Preparation({ offer }: { offer: Offer }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof practiceAction>>>();
  const [busy, start] = useTransition();
  const { match, advice } = offer;
  const id = match.job.id;
  const practice = result?.practice;
  const proof = match.met.map(({skill}) => ({
    skills: skillLabel(skill), projects: offer.shown.find(s => s.skill === skill)?.projects?.join(", ") ?? "",
  }));
  const story = practice?.sources.find(source => source.kind === "story");
  return <div className="brief-tools">
    <p>{advice.reason}</p>
    {match.job.educationText && <blockquote><b>Employer wording</b><br/>{match.job.educationText}</blockquote>}
    {advice.kind === "investigate" && <details><summary>Draft a question for the employer</summary>
      <textarea aria-label="Editable employer question" rows={5} defaultValue={inquiry(match)} />
      <small>Review and copy the draft. Nothing has been sent.</small></details>}
    {advice.kind === "apply" && <details>
      <summary>Draft an application from my evidence</summary>
      {(["en","fr"] as const).map(language => {
        const draft = letter({title:match.job.title, company:null, internship:match.job.engagement === "internship", proof},language);
        return <details key={language}><summary>{language === "en" ? "English" : "Français"}</summary>
          <textarea aria-label={"Application draft " + language} lang={language} rows={10} defaultValue={draft.subject + "\n\n" + draft.body} />
        </details>;
      })}
      <small>Fill the placeholders, verify each claim and attach your CV before sending. Nothing has been sent.</small>
    </details>}
    <div className="controls">
      <button disabled={busy} onClick={() => start(async () => setResult(await practiceAction(id).catch(() => null)))}>
        {busy ? "Preparing…" : practice ? "Refresh practice" : "Practise here"}</button>
      <Link href={"/cv?for=" + encodeURIComponent(id)}>Tailor my CV</Link>
      <Link href={"/companies/" + encodeURIComponent(match.job.companyId) + "#stories"}>Student stories</Link>
    </div>
    {result === null && <p role="alert">Couldn’t check this role. Refresh the briefing and try again.</p>}
    {practice && <section aria-live="polite">
      <h3>Rehearse this example</h3><p>{practice.action}</p><small>{practice.why}</small>
      {practice.communityTip && story && <p>Others encountered “{practice.communityTip.theme}”. This is one student’s experience. <Link href={story.href}>Read the story</Link></p>}
      {result.unavailable && <small>Student stories are unavailable right now.</small>}
    </section>}
  </div>;
}
