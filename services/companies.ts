// Owner: Aymane. Y2: company rows, read with the student's own access (reviewed ones, plus any they suggested).
import { Company, type Viewer } from "@/lib/contracts";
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
