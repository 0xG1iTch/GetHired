// Owner: Aymane. Y2: company rows, read with the student's own access (reviewed ones, plus any they suggested).
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError, Company, type Viewer } from "@/lib/contracts";
import { isSharedMailbox } from "@/lib/apply";
import { MAX_CITIES } from "@/lib/cities";
import { findCompany } from "@/lib/experience";
import { companyRefusals } from "@/lib/offers";
import { companyPage } from "@/lib/people-links";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export const companyColumns = "id,name,is_fictional,company_aliases(alias)";

export const parseCompany = (row: { id: string; name: string; is_fictional: boolean; company_aliases: { alias: string }[] }) =>
  Company.parse({ id: row.id, name: row.name, isFictional: row.is_fictional, aliases: row.company_aliases.map((a) => a.alias) });

// shortcut: sends every company to the form, fine up to about 1000 (the API's row limit), then search on the server.
export async function listCompanies(viewer: Viewer): Promise<Company[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("companies").select(companyColumns).order("name");
  databaseFailure(error);
  return (data ?? []).map(parseCompany);
}

const Hires = z.enum(["morocco", "remote", "abroad"]);
const CompanyCard = z.object({ id: z.string(), name: z.string(), website: z.string().nullable(), careers_url: z.string().nullable(), sector: z.string().nullable(),
  about: z.string().nullable(), cities: z.array(z.string()), logo: z.string().nullable(), hires: z.array(Hires), country: z.string().nullable(), apply_email: z.string().nullable(), linkedin: z.string().nullable().default(null), facts_checked_on: z.string().nullable() })
  .transform(({ careers_url, apply_email, facts_checked_on, ...row }) => ({ ...row, careersUrl: careers_url, applyEmail: apply_email, checkedOn: facts_checked_on }));
export type CompanyCard = z.infer<typeof CompanyCard>;
/** Facts read on the company's own site, empty where we don't know. Without ids: the directory of every real company that has them. */
export async function companyCards(viewer: Viewer, ids?: string[]): Promise<CompanyCard[]> {
  const { client } = await requireIdentitySession(viewer);
  const query = client.from("companies").select("id,name,website,careers_url,sector,about,cities,logo,hires,country,apply_email,linkedin,facts_checked_on");
  const { data, error } = await (ids ? query.in("id", ids) : query.not("facts_checked_on", "is", null).eq("is_fictional", false)).order("name");
  databaseFailure(error);
  return z.array(CompanyCard).parse(data ?? []);
}

const link = z.union([z.literal("").transform(() => null), z.url({ protocol: /^https$/, error: "Links must start with https://" }).max(300).refine((u) => !new URL(u).username, "This link can't be used.")
  .refine((u) => !/linkedin\.com\/(in|pub)\//i.test(u), "This is one person's profile. Give the company's own page.")]);
const optional = (min: number, max: number, message: string) => z.string().trim().max(max, message).transform((t) => t || null).refine((t) => !t || t.length >= min, message);
export const CompanyInput = z.object({
  name: z.string().trim().min(2, "Write the company name.").max(100),
  website: link, careersUrl: link,
  sector: optional(2, 40, "Write the sector in 2 to 40 letters."),
  about: optional(5, 160, "Say what it does in 5 to 160 letters."),
  cities: z.array(z.string().trim().min(1).max(80)).max(MAX_CITIES).transform((c) => [...new Set(c)]),
  logo: z.string().max(40_000, "This logo is too large.").refine(isLogo, "We can't read this logo. Choose the image again.").transform((l) => l || null),
  hires: z.array(Hires).max(3).transform((h) => [...new Set(h)]).refine((h) => !(h.includes("abroad") && h.includes("morocco")), "Choose in Morocco or only in other countries, not both."),
  country: optional(2, 40, "Write the country in 2 to 40 letters."),
  applyEmail: z.string().trim().toLowerCase().refine((e) => !e || isSharedMailbox(e), "Give a mailbox a team shares, such as careers@ or recrutement@, never one person's address.").transform((e) => e || null),
  linkedin: z.string().trim().max(300).refine((t) => !t || companyPage(t), "Give the company's own LinkedIn page, such as https://www.linkedin.com/company/name, never one person's profile.").transform(companyPage).default(null),
}).strict();
/** Empty, one of our own files, or a small PNG made by the form. The first bytes must say PNG, whatever the text claims. */
export function isLogo(logo: string): boolean {
  if (!logo || /^\/logos\/[a-z0-9-]+\.png$/.test(logo)) return true;
  const data = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(logo)?.[1];
  const bytes = data ? Buffer.from(data, "base64") : null;
  return !!bytes && bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.readUInt32BE(16) <= 128 && bytes.readUInt32BE(20) <= 128;
}
type CompanyFacts = z.infer<typeof CompanyInput>;
/** The same fields on the student's form and on the Review page. */
export function companyFields(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  return { name: text("name"), website: text("website"), careersUrl: text("careersUrl"), sector: text("sector"), about: text("about"), cities: text("cities").split(",").map((c) => c.trim()).filter(Boolean),
    logo: text("logo"), hires: form.getAll("hires").map(String), country: text("country"), applyEmail: text("applyEmail"), linkedin: text("linkedin") };
}
const parsed = (raw: unknown): CompanyFacts => {
  const result = CompanyInput.safeParse(raw);
  if (!result.success) throw new AppError("invalid", result.error.issues[0]?.message ?? "Check the form, then save again.");
  return result.data;
};
const DAILY = 5;

/** Saves a company for this student and sends it to a reviewer. One we already know in detail is opened instead of copied. */
export async function submitCompany(viewer: Viewer, raw: unknown): Promise<{ companyId: string; known: boolean }> {
  const facts = parsed(raw);
  const { client, user } = await requireIdentitySession(viewer);
  const same = findCompany(facts.name, await listCompanies(viewer));
  if (same) {
    const [[card], mine] = await Promise.all([companyCards(viewer, [same.id]), myCompanies(viewer)]);
    if (same.isFictional || card?.checkedOn || mine.some((c) => c.id === same.id)) return { companyId: same.id, known: true };
  }
  const recent = await client.from("company_submissions").select("company_id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  databaseFailure(recent.error);
  if (!viewer.isReviewer && (recent.count ?? 0) >= DAILY) throw new AppError("invalid", `You can add ${DAILY} companies a day. Try again tomorrow.`);
  const admin = importClient(), id = `suggested-${randomUUID()}`;
  databaseFailure((await admin.from("companies").insert({ id, name: facts.name, reviewed: false, website: facts.website, careers_url: facts.careersUrl, sector: facts.sector, about: facts.about, cities: facts.cities,
    logo: facts.logo, hires: facts.hires, country: facts.country, apply_email: facts.applyEmail, linkedin: facts.linkedin })).error);
  const { error } = await admin.from("company_submissions").insert({ company_id: id, user_id: user.id });
  if (error) { await admin.from("companies").delete().eq("id", id); databaseFailure(error); } // leave nothing behind that nobody owns
  return { companyId: id, known: false };
}

const Mine = z.object({ company_id: z.string(), status: z.enum(["waiting", "published", "refused"]), reason: z.string().nullable(), companies: z.object({ name: z.string() }).nullable() })
  .transform((row) => ({ id: row.company_id, name: row.companies?.name ?? "This company", status: row.status, reason: row.reason }));
export type MyCompany = z.infer<typeof Mine>;
/** The companies this student added, newest first. RLS hides everyone else's. */
export async function myCompanies(viewer: Viewer): Promise<MyCompany[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("company_submissions").select("company_id,status,reason,companies(name)").order("created_at", { ascending: false });
  databaseFailure(error);
  return z.array(Mine).parse(data ?? []);
}
/** Takes back a company that isn't public. A confirmed one belongs to everyone. */
export async function removeCompany(viewer: Viewer, companyId: unknown): Promise<void> {
  const { user } = await requireIdentitySession(viewer);
  const mine = (await myCompanies(viewer)).find((c) => c.id === companyId && c.status !== "published");
  if (!mine) throw new AppError("not-found", "This company changed. Reload the page.");
  databaseFailure((await importClient().from("company_submissions").delete().eq("company_id", mine.id).eq("user_id", user.id).neq("status", "published")).error);
}

const Waiting = z.object({ id: z.string(), name: z.string(), website: z.string().nullable(), careers_url: z.string().nullable(), sector: z.string().nullable(), about: z.string().nullable(), cities: z.array(z.string()),
  logo: z.string().nullable(), hires: z.array(Hires), country: z.string().nullable(), apply_email: z.string().nullable(), linkedin: z.string().nullable().default(null), is_mine: z.boolean() });
/** Companies students added or typed that nobody confirmed yet. Empty for anyone who isn't a reviewer (ARCH-E6). */
export async function listCompaniesToReview(viewer: Viewer): Promise<z.infer<typeof Waiting>[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("companies_to_review");
  databaseFailure(error);
  return z.array(Waiting).parse(data ?? []);
}

/** Approves under the given name, joins the known company that already has it, or refuses when the name is null. `facts` are what the reviewer checked. */
export async function reviewCompany(viewer: Viewer, companyId: unknown, approvedName: unknown, facts?: unknown, why?: unknown): Promise<void> {
  const { client } = await requireIdentitySession(viewer);
  const checked = approvedName !== null && facts ? parsed(facts) : null;
  const known = checked && (checked.website || checked.about || checked.linkedin); // a bare name has no facts to call "checked"
  const { error } = await client.rpc("review_company", { company: String(companyId), approved_name: approvedName === null ? null : String(approvedName),
    facts: known ? { website: checked.website, careers_url: checked.careersUrl, sector: checked.sector, about: checked.about, cities: checked.cities,
      logo: checked.logo, hires: checked.hires, country: checked.country, apply_email: checked.applyEmail, linkedin: checked.linkedin } : null,
    why: approvedName === null ? z.enum(companyRefusals).safeParse(why).data ?? null : null });
  if (error?.code === "42501") throw new AppError("not-found", "This company isn't waiting any more.");
  // 23514: a length or a link. 23505: one student already has the same record at the known company.
  if (error?.code === "23514" || error?.code === "23505") throw new AppError("invalid", "That name can't be used here.");
  databaseFailure(error);
}
