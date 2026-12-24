// What a fit score is made of, in words. The score itself comes from services/ranking.ts; nothing is scored here (CON-06).
import type { Match } from "./contracts";

export const WEIGHTS = { path: 30, skills: 35, evidence: 25, preferences: 10 } as const;
/** The highest fit a role can show. A listing never says everything the work needs, so there is always something to add. */
export const MAX_FIT = 95;

export type FitPart = { key: keyof typeof WEIGHTS; label: string; level: number | null; text: string };
type Scored = Pick<Match, "fit" | "parts" | "insufficientDetail">;

const amount = (level: number, all: string, most: string, some: string, none: string) =>
  level === 1 ? all : level >= 0.5 ? most : level > 0 ? some : none;

/** The four parts in a fixed order. `level` is null when a part can't count, and the words say why (ARCH-42: never the raw fraction). */
export function fitParts({ parts }: Pick<Match, "parts">): FitPart[] {
  const named = (level: number | null, what: string) => level === null ? `The listing names no ${what}`
    : amount(level, "You show all of them", "You show most of them", "You show some of them", "None confirmed yet");
  return [
    { key: "path", label: "Career path", level: parts.path, text: parts.path === null ? "You haven't chosen one yet"
      : amount(parts.path, "Same as yours", "Close to yours", "Close to yours", "Different from yours") },
    { key: "skills", label: "Required skills", level: parts.skills, text: named(parts.skills, "required skills") },
    { key: "evidence", label: "Tasks", level: parts.evidence, text: named(parts.evidence, "tasks") },
    { key: "preferences", label: "City, dates and pay", level: parts.preferences, text: parts.preferences === null ? "You set no preference"
      : amount(parts.preferences, "Fits what you asked for", "Fits most of what you asked for", "Fits part of what you asked for", "Doesn't fit, or the listing doesn't say") },
  ];
}

/** Without a career path, 30 of the 100 points were never checked. */
export const provisional = ({ parts, insufficientDetail }: Scored) => !insufficientDetail && parts.path === null;

export function fitText(match: Scored): string {
  if (match.insufficientDetail) return "Not scored";
  return `Fit ${match.fit % 1 ? match.fit.toFixed(1) : match.fit}/100${provisional(match) ? ", provisional" : ""}`;
}

/** A listing that asks for more experience than the student has can't score high, whatever skills they share. */
export function experienceLimit(asked: number, have: number): number {
  const gap = asked - have;
  return gap <= 0 ? MAX_FIT : gap <= 1 ? 80 : gap <= 2 ? 60 : 40;
}
const years = (n: number) => n === 1 ? "1 year" : `${n} years`;
/** Why experience holds a score back, or that it doesn't. */
export function experienceText({ experience }: Pick<Match, "experience">): string | null {
  if (!experience) return null;
  const { asked, have, limit } = experience;
  return limit === MAX_FIT ? `It asks for ${years(asked)} of experience, and yours covers it.`
    : `It asks for ${years(asked)} of experience and we count ${have === 0 ? "none" : years(have)} for you, so this score stops at ${limit}.`;
}
