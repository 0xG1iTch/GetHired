import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewTabs } from "@/components/review/tabs";
import { PageHeader } from "@/components/shell/page-header";
import "@/components/events/events.css";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { ReviewCompany } from "@/components/companies/review-company";
import { EventFields } from "@/components/events/event-fields";
import { RefuseOffer } from "@/components/offers/offer-status";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { emailRoute } from "@/lib/apply";
import { similarEvents, similarOffers } from "@/lib/duplicates";
import { eventRefusals, whenText } from "@/lib/events";
import { getServerEnv } from "@/lib/env";
import { isTechOffer } from "@/lib/offers";
import { knownSkills, skillLabel } from "@/lib/skills";
import { questionRefusals } from "@/lib/questions";
import { refusalReasons, toldText } from "@/lib/story";
import { listCompanies, listCompaniesToReview } from "@/services/companies";
import { listEvents, listEventsToReview } from "@/services/events";
import { listJobs } from "@/services/jobs";
import { lastCheck } from "@/services/offer-check";
import { listOffersToReview } from "@/services/offers";
import { listQuestionsToReview } from "@/services/questions";
import { listStoriesToReview } from "@/services/stories";
import { reviewStoryAction } from "../experiences/story-actions";
import { requireViewer } from "../viewer";
import { reviewEventAction } from "../events/actions";
import { reviewOfferAction, reviewQuestionAction, skipOpeningAction } from "./actions";

export const metadata: Metadata = { title: "Review" };

const results: Record<string, string> = {
  approved: "Published. Every signed-in student can read this version.",
  refused: "Not published. The author reads your reason and can send it again.",
  gone: "That one changed in the meantime, so nothing was done.",
  "offer-published": "Published in Live offers. Nobody sees who added it.",
  "offer-refused": "Not shared. The student reads your reason and keeps the offer in their own list.",
  "offer-invalid": "Not published. Confirm its company first, and check that we don't already have an offer with the same link.",
  "company-first": "Your offer is saved. Confirm its company below, then publish it.",
  "event-published": "Published in Events. Nobody sees who added it.",
  "event-refused": "Not published. If a student added it, they read your reason and still see it.",
  "event-invalid": "Not published. Check its name, link and dates.",
  "company-approved": "Company confirmed. Its records can be counted, and its stories published.",
  "company-refused": "Not published. The student reads your reason, and only they still see it.",
  "question-published": "Published on the company's page, without saying who sent it, unless the author of an answer chose to show their login.",
  "question-refused": "Not published. The author reads your reason and can write it again.",
  "opening-skipped": "Skipped. The automatic check won't show it here again.",
  "company-invalid": "Nothing was saved. Check the name's length and the links, or refuse it if the student already has the same record there.",
};

// Owner: Aymane. Y4. Reviewers never see who wrote a story or who reported it.
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.isReviewer) notFound();
  const [stories, companies, offers, events, known, jobs, allEvents, check, questions, { result }] = await Promise.all([
    listStoriesToReview(viewer), listCompaniesToReview(viewer), listOffersToReview(viewer), listEventsToReview(viewer), listCompanies(viewer), listJobs(viewer), listEvents(viewer), lastCheck(viewer), listQuestionsToReview(viewer), searchParams]);
  const appUrl = getServerEnv().APP_URL; // not set on every laptop
  const public_ = jobs.filter((job) => !job.isFictional), names = new Map(known.map((c) => [c.id, c.name])), link = "text-primary underline underline-offset-4";
  return (
    <>
      <PageHeader title="Review">
        Everything students send waits here first. You never see who sent it.
      </PageHeader>
      <ReviewTabs on="waiting" />
      {result && results[result] && <p role="status" className="mb-4">{results[result]}</p>}
      <nav aria-label="Waiting" className="filters mb-8">{([["companies", "Companies", companies], ["offers", "Offers", offers], ["events", "Events", events], ["stories", "Stories", stories], ["questions", "Questions", questions]] as const).map(([id, label, list]) => <a key={id} href={`#${id}`}>{label}<small>{list.length}</small></a>)}{check && <a href="#automatic">Found automatically<small>{check.unsure.length}</small></a>}</nav>

      <h2 id="companies" className="mb-3 scroll-mt-5 text-2xl font-semibold">New companies ({companies.length})</h2>
      {!companies.length && <p className="rounded-lg border p-6">No new company.</p>}
      {companies.length > 0 && <p className="mb-2">Open the website first and correct what is wrong: what you confirm is what everyone reads. To join a company we already have, choose its name. We keep the facts we have already checked.</p>}
      <datalist id="known-companies">{known.filter((c) => !c.isFictional).map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <ul className="grid gap-5 empty:hidden">{companies.map((c) => <li key={c.id}><ReviewCompany company={c} known={known.filter((k) => !k.isFictional && k.id !== c.id)} /></li>)}</ul>
      <h2 id="offers" className="mt-10 mb-3 scroll-mt-5 text-2xl font-semibold">Offers ({offers.length})</h2>
      {!offers.length ? <p className="rounded-lg border p-6">No offer to review. You can <Link href="/opportunities/new" className="text-primary underline">add one yourself</Link>.</p>
        : <p className="mb-2">Open the link first. Publish only if it opens this offer, it is still open, and it is in Morocco or remote from Morocco.</p>}
      <ul className="divide-y border-y empty:hidden">
        {offers.map((o) => { const email = emailRoute(o.apply_url), twins = similarOffers({ id: o.id, title: o.title, companyId: o.company_id, city: o.city, engagement: o.engagement, applyUrl: o.apply_url }, public_); return (
          <li key={o.id} className="py-5">
            <h3 className="text-xl font-semibold break-words">{o.title}</h3>
            <p className="text-muted-foreground">{o.company_name} · {o.engagement} · {fieldLabels[o.field]} · {o.city ?? "city not given"}{o.remote === "morocco-only" && " · remote from Morocco"}{o.is_mine && " · added by you"}</p>
            <p className="mt-2">{email ? <>By email: <strong className="break-all">{email.address}</strong>. Check that the employer published this address for applications.</> : <a href={o.apply_url} target="_blank" rel="noreferrer" className={`break-all ${link}`}>{o.apply_url}</a>}</p>
            {twins.length > 0 && <p className="note"><strong>Maybe a duplicate of</strong> {twins.map((t, i) => <span key={t.id}>{i > 0 && ", "}<Link href={`/opportunities/${encodeURIComponent(t.id)}`} className={link}>{t.title}, {names.get(t.companyId)}</Link></span>)}</p>}
            {!isTechOffer({ title: o.title, field: o.field, requiredSkills: o.required_skills, tasks: o.tasks }) && <p className="note"><strong>It doesn&apos;t look like a tech offer.</strong> No role or technical skill we know is named.</p>}
            <p className="mt-2">Requires: {o.required_skills.map((s) => skillLabel(s) + (knownSkills.has(s) ? "" : " (new skill, check its spelling)")).join(", ") || "no skill named"}.{o.preferred_skills.length > 0 && ` Nice to have: ${o.preferred_skills.map(skillLabel).join(", ")}.`} Work: {o.tasks.map(skillLabel).join(", ") || "not described"}.</p>
            {o.education_text && <p>Study condition: “{o.education_text}”</p>}
            <p className="text-sm text-muted-foreground">{[o.min_years !== null && `Asks for ${o.min_years} ${o.min_years === 1 ? "year" : "years"} of experience`, o.monthly_mad && `${o.monthly_mad.toLocaleString("en-GB")} MAD a month`, o.starts_on && `Starts ${day(o.starts_on)}`, o.expires_on ? `Closes ${day(o.expires_on)}` : "No closing date"].filter(Boolean).join(" · ")}</p>
            <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
              {o.company_ready ? <form action={reviewOfferAction}><input type="hidden" name="jobId" value={o.id} /><Button type="submit" name="decision" value="approve" className="h-11 px-4">Publish</Button></form>
                : <p>Confirm the company first, then publish.</p>}
              <RefuseOffer jobId={o.id} label="Don&apos;t publish" />
            </div>
          </li>
        ); })}
      </ul>

      {check && <section id="automatic" className="scroll-mt-5" aria-labelledby="automatic-title">
        <h2 id="automatic-title" className="mt-10 mb-3 text-2xl font-semibold">Found automatically, not sure ({check.unsure.length})</h2>
        <p className="mb-2">The last check read {check.boards - check.failed.length} of {check.boards} company sites and {check.found} openings, on {day(check.finished_at)} at {check.finished_at.slice(11, 16)} UTC. It added {check.added} and closed {check.closed} on its own.{check.failed.length > 0 && ` No answer from ${check.failed.join(", ")}.`}{check.unsure.length > 0 && " Open each link. Add it if it is a tech offer for beginners, or skip it so later checks leave it out."}</p>
        <ul className="divide-y border-y empty:hidden">{check.unsure.map((o) => <li key={o.url} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
          <div className="min-w-0"><a href={o.url} target="_blank" rel="noreferrer" className={link}>{o.title}</a><p className="text-sm text-muted-foreground">{o.company}. {o.why}</p></div>
          <div className="flex items-center gap-5"><Link href={`/opportunities/new?link=${encodeURIComponent(o.url)}`} className="inline-flex min-h-11 items-center underline">Add it</Link>
            <form action={skipOpeningAction}><input type="hidden" name="url" value={o.url} /><Button type="submit" variant="outline" className="h-11 px-4" aria-label={`Skip ${o.title}`}>Skip</Button></form></div></li>)}</ul></section>}

      <h2 id="events" className="mt-10 mb-3 scroll-mt-5 text-2xl font-semibold">Events ({events.length})</h2>
      {!events.length ? <p className="rounded-lg border p-6">No event to review.</p> : <p className="mb-2">Open its page first. Publish only if it is about tech or careers, it isn&apos;t over, and the dates match.</p>}
      <ul className="grid gap-5 empty:hidden">{events.map((e) => { const twins = similarEvents(e, allEvents); return <li key={e.id} className="rounded-lg border p-5">
        {e.isMine && <p className="mb-2 text-sm text-muted-foreground">Added by you</p>}
        <p className="mb-4"><a href={e.url} target="_blank" rel="noreferrer" className={`break-all ${link}`}>Open {e.url}</a></p>
        {twins.length > 0 && <p className="note mb-4"><strong>Maybe a duplicate of</strong> {twins.map((t) => `${t.title}, ${whenText(t)}`).join("; ")}</p>}
        <form action={reviewEventAction} className="grid gap-6"><input type="hidden" name="eventId" value={e.id} />
          <EventFields start={{ title: e.title, kind: e.kind, organizer: e.organizer ?? "", about: e.about ?? "", topics: e.topics, startsOn: e.startsOn ?? "", endsOn: e.endsOn ?? "", registerBy: e.registerBy ?? "", place: e.place, city: e.city ?? "", country: e.country ?? "", url: e.url, logo: e.logo ?? "" }} />
          <Button type="submit" name="decision" value="approve" className="h-11 w-fit px-4">Publish</Button></form>
        <form action={reviewEventAction} className="mt-4 flex flex-wrap items-end gap-3 border-t pt-4"><input type="hidden" name="eventId" value={e.id} />
          <label>Reason the student reads<select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3"><option value="" disabled>Choose a reason</option>{eventRefusals.map((r) => <option key={r}>{r}</option>)}</select></label>
          <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button></form>
      </li>; })}</ul>

      <h2 id="stories" className="mt-10 mb-3 scroll-mt-5 text-2xl font-semibold">Stories ({stories.length})</h2>
      {stories.length > 0 && <p className="mb-2">Publish only text that names nobody and has no link, confidential question or solution.</p>}
      {!stories.length && <p className="rounded-lg border p-6">No story to review.</p>}
      <ul className="divide-y border-y empty:hidden">
        {stories.map((s) => (
          <li key={s.id} className="py-5">
            <h3 className="text-xl font-semibold">{s.companyName ?? "Company not reviewed yet"}</h3>
            <p className="text-sm text-muted-foreground">
              {fieldLabels[s.field]}, {s.engagement}, {s.year}, {s.kind === "work" ? "worked there" : "applied"}, {toldText[s.toldBy].toLowerCase()}, version {s.revision}
            </p>
            {s.reported && <p className="mt-2 font-semibold">Reported and hidden: {s.reasons.join(", ")}</p>}
            <StoryText story={s} />
            {s.isMine ? <p className="mt-4">This is your own story, so another reviewer must check it.</p> : (
              <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
                {s.companyName ? (
                  <form action={reviewStoryAction}>
                    <input type="hidden" name="versionId" value={s.id} />
                    <Button type="submit" name="decision" value="approve" className="h-11 px-4">Publish</Button>
                  </form>
                ) : <p>Confirm the company first, then publish.</p>}
                <form action={reviewStoryAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="versionId" value={s.id} />
                  <label>Reason the author reads
                    <select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3">
                      <option value="" disabled>Choose a reason</option>
                      {refusalReasons.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </label>
                  <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button>
                </form>
              </div>
            )}
          </li>
        ))}
      </ul>

      <h2 id="questions" className="mt-10 mb-3 scroll-mt-5 text-2xl font-semibold">Questions and answers ({questions.length})</h2>
      {!questions.length ? <p className="rounded-lg border p-6">Nothing to read.</p>
        : <p className="mb-2">Refuse a text that names someone, gives a way to contact them, or shares the content of a confidential test.</p>}
      <ul className="divide-y border-y empty:hidden">{questions.map((q) => <li key={q.id} className="py-5">
        {q.reported && <p className="mb-2 font-semibold">Reported: {q.reasons.join(", ")}. Hidden until you decide.</p>}
        <h3 className="text-xl font-semibold break-words">{q.answer_to ? "Answer" : "Question"}, {q.company_name}</h3>
        {q.answer_to && <p className="text-muted-foreground">To: {q.answer_to}</p>}
        <p className="mt-2 whitespace-pre-line break-words">{q.body}</p>
        {q.shows_login && <p className="mt-1 text-sm text-muted-foreground">The author chose to show their 42 login once it is published.</p>}
        {q.is_mine ? <p className="mt-3">You wrote this one, so another reviewer has to decide.</p> : <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
          <form action={reviewQuestionAction}><input type="hidden" name="id" value={q.id} /><Button type="submit" name="decision" value="approve" className="h-11 px-4">Publish</Button></form>
          <form action={reviewQuestionAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="id" value={q.id} />
            <label>Reason the author reads<select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3"><option value="" disabled>Choose a reason</option>{questionRefusals.map((r) => <option key={r}>{r}</option>)}</select></label>
            <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button></form></div>}
      </li>)}</ul>

      {appUrl && <details className="mt-10 rounded-lg border p-5"><summary className="cursor-pointer font-semibold">Manage GetHired from Claude or ChatGPT</summary>
        <p className="mt-3">Your own assistant can add, change or close offers, events and companies, also from your phone. Only reviewers can connect one.</p>
        <ol className="mt-3 grid list-decimal gap-2 pl-5"><li>In Claude, open Settings, then Connectors, and add a custom connector. In ChatGPT, turn on developer mode first, then add it under Connectors.</li>
          <li>Paste this address: <code className="break-all select-all rounded bg-muted px-1.5 py-0.5">{new URL("/mcp", appUrl).href}</code></li><li>Sign in here with GitHub, then press Allow.</li></ol>
        <p className="mt-3 text-sm text-muted-foreground">Read its preview before you agree: what it publishes, every student sees. Students&apos; stories, questions and answers are never sent to it.</p></details>}
    </>
  );
}
