// Owner: Aymane. What to do next, and which companies to look at first, read from the student's own ranked openings.
// Both take the list from matching.findOpenings, so policy, consent and suppression are already applied (ARCH-16, ARCH-52).
import type { Company, Match, Viewer } from "@/lib/contracts";
import { community } from "./community";
import { evidence } from "./evidence";
import { careerPaths } from "./paths";
import { getPreferences } from "./preferences";
import { nextSkills, type NextSkill } from "./ranking";

export async function suggestNextSkills(viewer: Viewer, matches: Match[]): Promise<NextSkill[]> {
  const [rows, choice] = await Promise.all([evidence.listEvidence(viewer), getPreferences(viewer)]);
  const path = careerPaths.find((p) => p.id === choice.pathId) ?? null;
  return nextSkills(matches, { path, evidence: rows, preferences: choice.preferences });
}

export type CompanyOpenings = { company: Company; matches: Match[] };

/** Facts, never a rating (PROD-11). Companies keep the order of the job list, so matches[0] is the best role there. */
export async function companiesForViewer(viewer: Viewer, matches: Match[]): Promise<CompanyOpenings[]> {
  const byCompany = Map.groupBy(matches, (m) => m.job.companyId);
  return Promise.all([...byCompany].map(async ([id, own]) => ({ company: await community.getCompany(viewer, id), matches: own })));
}
