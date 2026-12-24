// Owner: Aymane. Offers students add: private at once, shared after a review. Ownership is checked here and by RLS.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError, Engagement, Field, Slug, type Viewer } from "@/lib/contracts";
import { emailRoute, isSharedMailbox } from "@/lib/apply";
import { similarOffers, sameLink } from "@/lib/duplicates";
import { findCompany } from "@/lib/experience";
import { isShortLink } from "@/lib/listing";
import { isTechOffer, notTech, offerRefusals, OWN_SOURCE, type Submission } from "@/lib/offers";
import { knownSkills, ownSkills } from "@/lib/skills";
import { changeCareer } from "./career-actions";
import { listCompanies } from "./companies";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";
import { listJobs } from "./jobs";

const DAILY = 10;
const Skills = (max: number) => z.array(z.string().refine((s) => knownSkills.has(s))).max(max).transform((s) => [...new Set(s)]);
const today = () => new Date().toISOString().slice(0, 10);
export const OfferInput = z.object({
  companyName: z.string().trim().min(2, "Write the company name.").max(100),
  confirmedCompanyId: Slug.nullable(), // what the student saw on screen; null = a company we don't know
  title: z.string().trim().min(3, "Write the job title.").max(140),
  field: Field, engagement: Engagement,
  city: z.string().trim().max(80).transform((c) => c || null), remote: z.boolean(),
  inMorocco: z.literal(true, "Only offers in Morocco, or remote from Morocco, can be added."),
  requiredSkills: Skills(15), preferredSkills: Skills(15).default([]), tasks: Skills(15),
  // Skills the listing names and our list doesn't have. A reviewer sees them marked as new (SRC-33).
  otherSkills: z.array(z.string()).max(8).default([]).refine((s) => ownSkills(s), "Write each new skill in 2 to 40 letters.").transform((s) => ownSkills(s)!),
  educationText: z.string().trim().max(300).transform((t) => t || null),
  monthlyMad: z.number().int().positive().max(500_000).nullable(),
  minYears: z.number().int().min(0).max(20).nullable().default(null),
  startsOn: z.iso.date().nullable(),
  expiresOn: z.iso.date().nullable().refine((d) => !d || d >= today(), "This offer already closed."),
  // A web page, or a mailto: link when the employer only takes applications by email.
  applyUrl: z.string().max(500).refine((u) => emailRoute(u) !== null || z.url({ protocol: /^https?$/ }).safeParse(u).success, "Paste the full link to the offer, starting with https://, or give the email address to write to.")
    .refine((u) => emailRoute(u) !== null || !URL.canParse(u) || !new URL(u).username, "This link can't be used."),
  share: z.boolean(),
  different: z.boolean().default(false), // the student says it isn't the similar offer we showed them
}).strict();

const onePerson = "We publish only mailboxes a team shares, such as careers@ or recrutement@. Give the offer's web page instead, or keep it for yourself.";
const publishable = (applyUrl: string) => { const email = emailRoute(applyUrl); return !email || isSharedMailbox(email.address); };
const shortLink = "This is a short link. Open it, then paste the address of the page it leads to.";
/** What keeps an offer from being shown to everyone, or null. Every way of publishing one asks this first. */
export const cantPublish = (o: Parameters<typeof isTechOffer>[0] & { applyUrl: string }) => !isTechOffer(o) ? notTech : !publishable(o.applyUrl) ? onePerson : isShortLink(o.applyUrl) ? shortLink : null;

/** Saves the offer for this student, tracks it, and returns the page to open. An offer we already have is tracked, never copied. */
export async function addOffer(viewer: Viewer, raw: unknown, { follow = true } = {}): Promise<{ jobId: string; known: boolean; newCompanyId?: string }> {
  const parsed = OfferInput.safeParse(raw);
  if (!parsed.success) throw new AppError("invalid", parsed.error.issues[0]?.code === "invalid_type" || !parsed.error.issues[0]?.message ? "Check the form, then save again." : parsed.error.issues[0].message);
  const o = parsed.data;
  const { client, user } = await requireIdentitySession(viewer);
  const track = async (jobId: string) => { if (follow) await changeCareer(viewer, { action: "track", decision: { jobId, stage: "saved", followUp: null } }); };

  const requiredSkills = [...new Set([...o.requiredSkills, ...o.otherSkills])];
  const refusal = o.share && cantPublish({ ...o, requiredSkills });
  if (refusal) throw new AppError("invalid", refusal);
  const all = await listJobs(viewer), twin = all.find((job) => sameLink(job.applyUrl, o.applyUrl));
  if (twin) {
    const { data } = await client.from("career_decisions").select("job_id").eq("job_id", twin.id).maybeSingle();
    if (!data) await track(twin.id); // never overwrite a stage they already set
    return { jobId: twin.id, known: true };
  }
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const recent = await client.from("job_submissions").select("job_id", { count: "exact", head: true }).gte("created_at", since);
  databaseFailure(recent.error);
  if (!viewer.isReviewer && (recent.count ?? 0) >= DAILY) throw new AppError("invalid", `You can add ${DAILY} offers a day. Try again tomorrow.`);

  const company = findCompany(o.companyName, await listCompanies(viewer));
  if ((company?.id ?? null) !== o.confirmedCompanyId) throw new AppError("invalid", "Check the company name, then save again.");
  const [close] = similarOffers({ ...o, id: null, companyId: company?.id ?? null }, all);
  if (close && !o.different) throw new AppError("invalid", `We may already have this offer: ${close.title}. If yours is a different one, tick the box that says so.`);
  const companyId = company?.id ?? `suggested-${randomUUID()}`, jobId = randomUUID(), admin = importClient();
  if (!company) databaseFailure((await admin.from("companies").insert({ id: companyId, name: o.companyName, reviewed: false })).error);
  const job = await admin.from("jobs").insert({ id: jobId, source_id: OWN_SOURCE, external_id: jobId, company_id: companyId, title: o.title, field: o.field, engagement: o.engagement,
    country: "MA", city: o.city, remote: o.remote ? "morocco-only" : "no", required_skills: requiredSkills, preferred_skills: o.preferredSkills.filter((s) => !requiredSkills.includes(s)), tasks: o.tasks.filter((t) => !requiredSkills.includes(t)),
    education_text: o.educationText, monthly_mad: o.monthlyMad, min_years: o.engagement === "internship" ? null : o.minYears, starts_on: o.startsOn, posted_on: today(), expires_on: o.expiresOn, last_checked_at: new Date().toISOString(), apply_url: o.applyUrl });
  const owner = job.error ? job : await admin.from("job_submissions").insert({ job_id: jobId, user_id: user.id, status: o.share ? "waiting" : "private" });
  if (owner.error) { // leave nothing behind that nobody owns
    await admin.from("jobs").delete().eq("id", jobId);
    if (!company) await admin.from("companies").delete().eq("id", companyId);
    databaseFailure(owner.error);
  }
  await track(jobId);
  return { jobId, known: false, ...(!company && { newCompanyId: companyId }) };
}

export async function mySubmissions(viewer: Viewer): Promise<Map<string, Submission>> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("job_submissions").select("job_id,status,reason").order("created_at", { ascending: false });
  databaseFailure(error);
  return new Map((data ?? []).map((row) => [row.job_id as string, { status: row.status, reason: row.reason } as Submission]));
}

/** RLS on the read proves ownership, then the write repeats the owner and the allowed states. */
async function own(viewer: Viewer, jobId: unknown, states: Submission["status"][]) {
  const { user } = await requireIdentitySession(viewer);
  const id = z.uuid().safeParse(jobId).data;
  const mine = id && (await mySubmissions(viewer)).get(id);
  if (!id || !mine || !states.includes(mine.status)) throw new AppError("not-found", "This offer changed. Reload the page.");
  return { id, userId: user.id };
}
export async function shareOffer(viewer: Viewer, jobId: unknown): Promise<void> {
  const { id, userId } = await own(viewer, jobId, ["private", "refused"]);
  const job = (await listJobs(viewer)).find((j) => j.id === id), refusal = job && cantPublish(job);
  if (refusal) throw new AppError("invalid", refusal === shortLink ? `${shortLink} Delete this offer and add it again with that address.` : refusal);
  databaseFailure((await importClient().from("job_submissions").update({ status: "waiting", reason: null }).eq("job_id", id).eq("user_id", userId).in("status", ["private", "refused"])).error);
}
/** Also takes back an offer that is still waiting. A published one belongs to everyone, so only a reviewer takes it down. */
export async function removeOffer(viewer: Viewer, jobId: unknown): Promise<void> {
  const { id, userId } = await own(viewer, jobId, ["private", "waiting", "refused"]);
  databaseFailure((await importClient().from("job_submissions").delete().eq("job_id", id).eq("user_id", userId).neq("status", "published")).error);
}

const Waiting = z.object({ id: z.uuid(), company_id: z.string(), company_name: z.string(), company_ready: z.boolean(), title: z.string(), field: Field, engagement: Engagement, city: z.string().nullable(), remote: z.string(),
  required_skills: z.array(z.string()), preferred_skills: z.array(z.string()), tasks: z.array(z.string()), education_text: z.string().nullable(), monthly_mad: z.number().nullable(), min_years: z.number().nullable(), starts_on: z.string().nullable(), expires_on: z.string().nullable(), apply_url: z.string(), is_mine: z.boolean() });
/** Empty for anyone who isn't a reviewer. Never says who added it, only whether it's the reviewer's own. */
export async function listOffersToReview(viewer: Viewer): Promise<z.infer<typeof Waiting>[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("offers_to_review");
  databaseFailure(error);
  return z.array(Waiting).parse(data ?? []);
}
export async function reviewOffer(viewer: Viewer, jobId: unknown, approve: boolean, why: unknown): Promise<void> {
  const reason = approve ? null : z.enum(offerRefusals).safeParse(why).data;
  if (!z.uuid().safeParse(jobId).success || reason === undefined) throw new AppError("invalid", "Choose a reason.");
  const { client } = await requireIdentitySession(viewer);
  const { error } = await client.rpc("review_offer", { offer: jobId, approve, why: reason });
  if (error?.code === "42501") throw new AppError("not-found", "This offer isn't waiting any more.");
  if (error?.code === "23514") throw new AppError("invalid", "Confirm the company first.");
  if (error?.code === "23505") throw new AppError("invalid", "We already have an offer with this link.");
  databaseFailure(error);
}
