"use server";
import { skillLabel } from "@/lib/skills";
import { listCompanies } from "@/services/companies";
import { matching } from "@/services/matching";
import { requireViewer } from "../viewer";

export type RoleLabel = { title: string; detail: string };

// Names for the student's own screen. Tool results leave them out when a source doesn't allow its listings in an AI prompt (SRC-10).
export async function roleLabels(ids: string[]): Promise<Record<string, RoleLabel>> {
  const viewer = await requireViewer();
  const [matches, companies] = await Promise.all([matching.findOpenings(viewer), listCompanies(viewer)]);
  const names = new Map(companies.map((c) => [c.id, c.name]));
  const list = (skills: string[], none: string) => skills.map(skillLabel).join(", ") || none;
  return Object.fromEntries(matches.filter((m) => ids.includes(m.job.id)).map((m) => [m.job.id, {
    title: `${m.job.title} · ${names.get(m.job.companyId) ?? "Company"}`,
    detail: `You show: ${list(m.met.map((e) => e.skill), "nothing confirmed yet")}. Still missing: ${list(m.missing, "nothing it lists")}.`,
  }]));
}
