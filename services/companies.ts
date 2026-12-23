// Owner: Aymane. Y2: company rows, read with the student's own access (reviewed ones, plus any they suggested).
import { z } from "zod";
import { AppError, Company, type Viewer } from "@/lib/contracts";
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

const CompanyCard = z.object({ id: z.string(), name: z.string(), website: z.string().nullable(), careers_url: z.string().nullable(), sector: z.string().nullable(),
  about: z.string().nullable(), cities: z.array(z.string()), logo: z.string().nullable(), facts_checked_on: z.string().nullable() })
  .transform(({ careers_url, facts_checked_on, ...row }) => ({ ...row, careersUrl: careers_url, checkedOn: facts_checked_on }));
export type CompanyCard = z.infer<typeof CompanyCard>;
/** Facts read on the company's own site, empty where we don't know. Without ids: the directory of every real company that has them. */
export async function companyCards(viewer: Viewer, ids?: string[]): Promise<CompanyCard[]> {
  const { client } = await requireIdentitySession(viewer);
  const query = client.from("companies").select("id,name,website,careers_url,sector,about,cities,logo,facts_checked_on");
  const { data, error } = await (ids ? query.in("id", ids) : query.not("facts_checked_on", "is", null).eq("is_fictional", false)).order("name");
  databaseFailure(error);
  return z.array(CompanyCard).parse(data ?? []);
}

/** Companies students typed that nobody confirmed yet. Empty for anyone who isn't a reviewer (ARCH-E6). */
export async function listCompaniesToReview(viewer: Viewer): Promise<{ id: string; name: string }[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("companies_to_review");
  databaseFailure(error);
  return data ?? [];
}

/** Approves under the given name, joins the known company that already has it, or refuses when the name is null. */
export async function reviewCompany(viewer: Viewer, companyId: unknown, approvedName: unknown): Promise<void> {
  const { client } = await requireIdentitySession(viewer);
  const { error } = await client.rpc("review_company", { company: String(companyId), approved_name: approvedName === null ? null : String(approvedName) });
  if (error?.code === "42501") throw new AppError("not-found", "This company isn't waiting any more.");
  // 23514: the name's length. 23505: one student already has the same record at the known company.
  if (error?.code === "23514" || error?.code === "23505") throw new AppError("invalid", "That name can't be used here.");
  databaseFailure(error);
}
