// Owner: Aymane. Y2: company rows, read with the student's own access (reviewed ones, plus any they suggested).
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
