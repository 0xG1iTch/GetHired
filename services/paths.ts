// Owner: Mohamed. A6: canonical career path catalogue and deterministic suggestPaths (ARCH-34 to ARCH-37).
import { z } from "zod";
import rawPaths from "@/fixtures/paths.json";
import { CareerPath, PathSuggestion, type Evidence, type Field, type Viewer } from "@/lib/contracts";
import { evidence as evidenceService } from "@/services/evidence";
import { knownSkills, skillsShownBy } from "@/lib/skills";
import { rankRoles, showsOf } from "./roles";

export const MAX_PATH_SUGGESTIONS = 3;
export const STRONG_MIN_CORE_SKILLS = 2;

export const careerPaths: readonly CareerPath[] = z.array(CareerPath).min(1).parse(rawPaths);

// Canonical skill slug allowlist shared by evidence verification (M3), jobs (A5), and ranking (A2).
export const allowedSkills = knownSkills;

function formatSkillList(skills: string[]): string {
  if (skills.length === 0) return "";
  if (skills.length === 1) return skills[0];
  if (skills.length === 2) return `${skills[0]} or ${skills[1]}`;
  return `${skills.slice(0, -1).join(", ")}, or ${skills.at(-1)}`;
}

// Pure and deterministic (ARCH-34 to ARCH-36): only confirmed evidence counts, and "strong" needs two core skills.
// The order comes from services/roles.ts, so a suggestion never disagrees with the career map.
export function suggestPathsFromEvidence(
  evidenceRows: readonly Evidence[],
  opts?: { interestedFields?: readonly Field[] },
): PathSuggestion[] {
  const confirmed = evidenceRows.filter((row) => row.status === "confirmed");
  return rankRoles(showsOf(evidenceRows), opts?.interestedFields).slice(0, MAX_PATH_SUGGESTIONS).map(({ role: path }) => {
    const core = new Set(path.coreSkills);
    const matching = confirmed.filter((row) => skillsShownBy(row.skill).some((skill) => core.has(skill)));
    const supported = new Set(matching.flatMap((row) => skillsShownBy(row.skill)).filter((skill) => core.has(skill)));
    const missing = path.coreSkills.filter((skill) => !supported.has(skill));
    const isStrong = supported.size >= STRONG_MIN_CORE_SKILLS;
    const missingPreview = formatSkillList(missing.slice(0, 2));
    return PathSuggestion.parse({
      pathId: path.id,
      label: isStrong ? "strong" : "tentative",
      evidenceIds: [...new Set(matching.map((row) => row.id))].sort(),
      uncertainty: supported.size === 0 ? "Nothing confirmed for this path yet."
        : missing.length > 0 ? `No confirmed ${missingPreview} work yet.`
          : "All core skills are supported, though fit depends on your confirmed tasks and preferences.",
      clarifyingQuestion: isStrong ? null
        : supported.size === 0 ? `Have you built a project involving ${missingPreview} that you want to add?`
          : `To strengthen this path, have you personally worked on ${missingPreview}?`,
    });
  });
}

export async function suggestPaths(viewer: Viewer): Promise<PathSuggestion[]> {
  const rows = await evidenceService.listEvidence(viewer);
  return suggestPathsFromEvidence(rows);
}
