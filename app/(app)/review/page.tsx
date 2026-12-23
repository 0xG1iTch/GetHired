import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { StoryText } from "@/components/stories/story-text";
import { Button } from "@/components/ui/button";
import { fieldLabels } from "@/lib/experience";
import { refusalReasons } from "@/lib/story";
import { listCompanies, listCompaniesToReview } from "@/services/companies";
import { listStoriesToReview } from "@/services/stories";
import { reviewStoryAction } from "../experiences/story-actions";
import { requireViewer } from "../viewer";
import { reviewCompanyAction } from "./actions";

export const metadata: Metadata = { title: "Review" };

const results: Record<string, string> = {
  approved: "Published. Every signed-in student can read this version.",
  refused: "Not published. The author reads your reason and can send it again.",
  gone: "That one changed in the meantime, so nothing was done.",
  "company-approved": "Company confirmed. Its records can be counted, and its stories published.",
  "company-refused": "Not a company. It stays visible only to the student who typed it.",
  "company-invalid": "That name can't be used here. Check its length, or refuse it if the student already has the same record there.",
};

// Owner: Aymane. Y4. Reviewers never see who wrote a story or who reported it.
export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.isReviewer) notFound();
  const [stories, companies, known, { result }] = await Promise.all([
    listStoriesToReview(viewer), listCompaniesToReview(viewer), listCompanies(viewer), searchParams]);
  return (
    <>
      <PageHeader title="Review">
        Publish only text that names nobody and has no link, confidential question or solution.
      </PageHeader>
      {result && results[result] && <p role="status" className="mb-4">{results[result]}</p>}
      <h2 className="mb-3 text-2xl font-semibold">New companies ({companies.length})</h2>
      {!companies.length && <p className="rounded-lg border p-6">No new company.</p>}
      {companies.length > 0 && <p className="mb-2">Fix the name if needed. To join a company we already have, pick its name.</p>}
      <datalist id="known-companies">{known.filter((c) => !c.isFictional).map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <ul className="divide-y border-y empty:hidden">
        {companies.map((c) => (
          <li key={c.id} className="py-5">
            <form action={reviewCompanyAction} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="companyId" value={c.id} />
              <label className="grow">Company name
                <input name="name" list="known-companies" required minLength={2} maxLength={100} defaultValue={c.name} autoComplete="off"
                  className="mt-1 block w-full rounded-md border bg-background p-3" />
              </label>
              <Button type="submit" name="decision" value="approve" className="h-11 px-4">Confirm</Button>
              <Button type="submit" name="decision" value="refuse" variant="outline" formNoValidate className="h-11 px-4">Not a company</Button>
            </form>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-2xl font-semibold">Stories ({stories.length})</h2>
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
