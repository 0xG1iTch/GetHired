// Owner: Mohamed. A6: canonical career path catalogue and deterministic suggestPaths (ARCH-34 to ARCH-37).
import { z } from "zod";
import rawPaths from "@/fixtures/paths.json";
import { CareerPath, PathSuggestion, type Evidence, type Field, type Viewer } from "@/lib/contracts";
import { evidence as evidenceService } from "@/services/evidence";

export const MAX_PATH_SUGGESTIONS = 3;
export const STRONG_MIN_CORE_SKILLS = 2;

export const careerPaths: readonly CareerPath[] = z.array(CareerPath).min(1).parse(rawPaths);

// Canonical skill slug allowlist shared by evidence verification (M3), jobs (A5), and ranking (A2).
export const allowedSkills: ReadonlySet<string> = new Set(
  careerPaths.flatMap((path) => [...path.coreSkills, ...path.tasks]),
);

function formatSkillList(skills: string[]): string {
  if (skills.length === 0) return "";
  if (skills.length === 1) return skills[0];
  if (skills.length === 2) return `${skills[0]} or ${skills[1]}`;
  return `${skills.slice(0, -1).join(", ")}, or ${skills.at(-1)}`;
}

type RankedPath = {
  path: CareerPath;
  fraction: number;
  interested: boolean;
  distinctProjects: number;
  suggestion: PathSuggestion;
};

// Pure deterministic ranking (ARCH-34 to ARCH-36):
// 1. Only confirmed evidence counts (proposed and rejected are ignored).
// 2. Strong requires at least 2 distinct supported core skills.
// 3. Order: fraction of core skills -> expressed interest -> distinct projects -> path id.
// 4. Raw fractions stay internal and are never returned.
export function suggestPathsFromEvidence(
  evidenceRows: readonly Evidence[],
  opts?: { interestedFields?: readonly Field[] },
): PathSuggestion[] {
  const confirmed = evidenceRows.filter((row) => row.status === "confirmed");
  const interested = new Set(opts?.interestedFields ?? []);

  const ranked: RankedPath[] = careerPaths.map((path) => {
    const coreSet = new Set(path.coreSkills);
    const matchingEvidence = confirmed.filter((row) => coreSet.has(row.skill));
    const supportedSkills = new Set(matchingEvidence.map((row) => row.skill));
    const missingSkills = path.coreSkills.filter((skill) => !supportedSkills.has(skill));
    const evidenceIds = [...new Set(matchingEvidence.map((row) => row.id))].sort();
    const distinctProjects = new Set(matchingEvidence.map((row) => row.projectId)).size;
    const isStrong = supportedSkills.size >= STRONG_MIN_CORE_SKILLS;

    const missingPreview = formatSkillList(missingSkills.slice(0, 2));
    const uncertainty =
      supportedSkills.size === 0
        ? `No confirmed ${path.title.toLowerCase()} evidence yet.`
        : missingSkills.length > 0
          ? `No confirmed ${missingPreview} work yet.`
          : "All core skills are supported, though fit depends on your confirmed tasks and preferences.";

    const clarifyingQuestion = isStrong
      ? null
      : supportedSkills.size === 0
        ? `Have you built a project involving ${missingPreview} that you want to add?`
        : `To strengthen ${path.title.toLowerCase()}, have you personally worked on ${missingPreview}?`;

    const suggestion = PathSuggestion.parse({
      pathId: path.id,
      label: isStrong ? "strong" : "tentative",
      evidenceIds,
      uncertainty,
      clarifyingQuestion,
    });

    return {
      path,
      fraction: supportedSkills.size / path.coreSkills.length,
      interested: interested.has(path.field),
      distinctProjects,
      suggestion,
    };
  });

  ranked.sort((a, b) => {
    if (b.fraction !== a.fraction) return b.fraction - a.fraction;
    if (b.interested !== a.interested) return Number(b.interested) - Number(a.interested);
    if (b.distinctProjects !== a.distinctProjects) return b.distinctProjects - a.distinctProjects;
    return a.path.id.localeCompare(b.path.id);
  });

  return ranked.slice(0, MAX_PATH_SUGGESTIONS).map((entry) => entry.suggestion);
}

export async function suggestPaths(viewer: Viewer): Promise<PathSuggestion[]> {
  const rows = await evidenceService.listEvidence(viewer);
  return suggestPathsFromEvidence(rows);
}
