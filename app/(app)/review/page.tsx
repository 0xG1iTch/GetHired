import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { CompanyFacts } from "@/components/companies/company-form";
import { RefuseOffer } from "@/components/offers/offer-status";
import { day } from "@/lib/day";
import { fieldLabels } from "@/lib/experience";
import { companyRefusals } from "@/lib/offers";
import { knownSkills, skillLabel } from "@/lib/skills";
import { refusalReasons } from "@/lib/story";
import { listCompanies, listCompaniesToReview } from "@/services/companies";
import { listOffersToReview } from "@/services/offers";
import { listStoriesToReview } from "@/services/stories";
import { reviewStoryAction } from "../experiences/story-actions";
import { requireViewer } from "../viewer";
import { reviewCompanyAction, reviewOfferAction } from "./actions";

export const metadata: Metadata = { title: "Review" };

const results: Record<string, string> = {
  approved: "Published. Every signed-in student can read this version.",
  refused: "Not published. The author reads your reason and can send it again.",
  gone: "That one changed in the meantime, so nothing was done.",
  "offer-published": "Published in Live offers. Nobody sees who added it.",
  "offer-refused": "Not shared. The student reads your reason and keeps the offer in their own list.",
  "offer-invalid": "Not published. Confirm its company first, and check that we don't already have an offer with the same link.",
  "company-first": "Your offer is saved. Confirm its company below, then publish it.",
  "company-approved": "Company confirmed. Its records can be counted, and its stories published.",
  "company-refused": "Not published. The student reads your reason, and only they still see it.",
  "company-invalid": "Nothing was saved. Check the name's length and the links, or refuse it if the student already has the same record there.",
};

// Owner: Aymane. Y4. Reviewers never see who wrote a story or who reported it.
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.isReviewer) notFound();
  const [stories, companies, offers, known, { result }] = await Promise.all([
    listStoriesToReview(viewer), listCompaniesToReview(viewer), listOffersToReview(viewer), listCompanies(viewer), searchParams]);
  return (
    <>
      <PageHeader title="Review">
        Everything students send waits here first. You never see who sent it.
      </PageHeader>
      {result && results[result] && <p role="status" className="mb-4">{results[result]}</p>}
      <h2 className="mb-3 text-2xl font-semibold">New companies ({companies.length})</h2>
      {!companies.length && <p className="rounded-lg border p-6">No new company.</p>}
      {companies.length > 0 && <p className="mb-2">Open the website first and correct what is wrong: what you confirm is what everyone reads. To join a company we already have, pick its name. We keep the facts we have already checked.</p>}
      <datalist id="known-companies">{known.filter((c) => !c.isFictional).map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <ul className="divide-y border-y empty:hidden">
        {companies.map((c) => (
          <li key={c.id} className="py-5">
            <form action={reviewCompanyAction} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="companyId" value={c.id} />
              <label className="sm:col-span-2">Company name{c.is_mine && " (added by you)"}
                <input name="name" list="known-companies" required minLength={2} maxLength={100} defaultValue={c.name} autoComplete="off"
                  className="mt-1 block w-full rounded-md border bg-background p-3" />
              </label>
              {c.website && <p className="sm:col-span-2"><a href={c.website} target="_blank" rel="noreferrer" className="break-all text-primary underline">Open {c.website}</a></p>}
              <CompanyFacts facts={c} />
              <div className="sm:col-span-2"><Button type="submit" name="decision" value="approve" className="h-11 px-4">Confirm</Button></div>
            </form>
            <form action={reviewCompanyAction} className="mt-4 flex flex-wrap items-end gap-3">
              <input type="hidden" name="companyId" value={c.id} />
              <label>Reason the student reads
                <select name="reason" required defaultValue="" className="mt-1 block max-w-full rounded-md border bg-background p-3"><option value="" disabled>Choose a reason</option>{companyRefusals.map((r) => <option key={r}>{r}</option>)}</select></label>
              <Button type="submit" name="decision" value="refuse" variant="outline" className="h-11 px-4">Don&apos;t publish</Button>
            </form>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-2xl font-semibold">Offers ({offers.length})</h2>
      {!offers.length ? <p className="rounded-lg border p-6">No offer to review. You can <Link href="/opportunities/new" className="text-primary underline">add one yourself</Link>.</p>
        : <p className="mb-2">Open the link first. Publish only if it opens this offer, it is still open, and it is in Morocco or remote from Morocco.</p>}
      <ul className="divide-y border-y empty:hidden">
        {offers.map((o) => (
          <li key={o.id} className="py-5">
            <h3 className="text-xl font-semibold break-words">{o.title}</h3>
            <p className="text-muted-foreground">{o.company_name} · {o.engagement} · {fieldLabels[o.field]} · {o.city ?? "city not given"}{o.remote === "morocco-only" && " · remote from Morocco"}{o.is_mine && " · added by you"}</p>
            <p className="mt-2"><a href={o.apply_url} target="_blank" rel="noreferrer" className="break-all text-primary underline">{o.apply_url}</a></p>
            <p className="mt-2">Requires: {o.required_skills.map((s) => skillLabel(s) + (knownSkills.has(s) ? "" : " (new skill, check its spelling)")).join(", ") || "no skill named"}. Work: {o.tasks.map(skillLabel).join(", ") || "not described"}.</p>
            {o.education_text && <p>Study condition: “{o.education_text}”</p>}
            <p className="text-sm text-muted-foreground">{[o.monthly_mad && `${o.monthly_mad.toLocaleString("en-GB")} MAD a month`, o.starts_on && `Starts ${day(o.starts_on)}`, o.expires_on ? `Closes ${day(o.expires_on)}` : "No closing date"].filter(Boolean).join(" · ")}</p>
            <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
              {o.company_ready ? <form action={reviewOfferAction}><input type="hidden" name="jobId" value={o.id} /><Button type="submit" name="decision" value="approve" className="h-11 px-4">Publish</Button></form>
                : <p>Confirm the company first, then publish.</p>}
              <RefuseOffer jobId={o.id} label="Don&apos;t publish" />
            </div>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-2xl font-semibold">Stories ({stories.length})</h2>
      {stories.length > 0 && <p className="mb-2">Publish only text that names nobody and has no link, confidential question or solution.</p>}
      {!stories.length && <p className="rounded-lg border p-6">No story to review.</p>}
      <ul className="divide-y border-y empty:hidden">
        {stories.map((s) => (
          <li key={s.id} className="py-5">
            <h3 className="text-xl font-semibold">{s.companyName ?? "Company not reviewed yet"}</h3>
            <p className="text-sm text-muted-foreground">
              {fieldLabels[s.field]}, {s.engagement}, {s.year}, {s.kind === "work" ? "worked there" : "applied"}, version {s.revision}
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
    </>
  );
}
