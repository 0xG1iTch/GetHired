import type { Match } from "./contracts";
import { skillLabel } from "./skills";

// These are next actions, never predictions or automatic exclusions.
export const labels = {
  apply: "Apply now", investigate: "Check first", prepare: "Prepare first", skip: "Skip for now",
} as const;
export type Advice = { kind: keyof typeof labels; reason: string };

// Stable within each group. Keep the original technical scores and community tie breaks.
export const priority = { apply: 0, investigate: 1, prepare: 2, skip: 3 } as const;

// Classify wording, never the student's credentials. Only fixed text reaches model tools.
export function studyAdvice(text: string | null) {
  if (!text?.trim()) return null;
  if (/or equivalent (?:work |professional |practical )?experience|ou exp[ée]rience (?:professionnelle )?[ée]quivalente/i.test(text))
    return { label:"Equivalent experience mentioned", reason:"Ask whether your 1337 projects count as equivalent experience.", question:"Can I show my 1337 project work as equivalent experience, and what evidence would you need?" };
  if (/final[- ]year|derni[èe]re ann[ée]e|currently enrolled|en cours de formation/i.test(text))
    return { label:"Check student status", reason:"Check which year of study or enrolment status the employer accepts.", question:"Does my current stage at 1337 meet your enrolment requirements? What proof should I provide?" };
  return { label:"Check education wording", reason:"Check whether the employer accepts 1337 training before investing time.", question:"Do you consider 1337’s project-based training as an alternative to the stated education requirement?" };
}

export function opportunityAdvice(m: Match): Advice {
  if (m.insufficientDetail || !m.job.requiredSkills.length)
    return { kind: "investigate", reason: "The listing gives too little detail. Ask which skills the team expects." };
  if (m.parts.path === null)
    return { kind: "investigate", reason: "Choose a direction in your setup to see how well this fits you." };
  if (m.parts.path === 0)
    return { kind: "skip", reason: "This work falls outside your current direction." };
  if (!m.met.length && m.missing.length > 1)
    return { kind: "skip", reason: "Your confirmed work covers none of the listed requirements yet. Focus on a closer role first." };
  const study = studyAdvice(m.job.educationText);
  if (study || m.eligibility === "needs-confirmation")
    return { kind:"investigate", reason:study?.reason ?? "Confirm the outstanding eligibility condition with the employer." };
  if (m.experience && m.experience.asked > m.experience.have)
    return { kind: "investigate", reason: "The employer asks for more experience than you recorded. Ask whether project work counts." };
  if (m.job.minYears && !m.experience)
    return { kind: "investigate", reason: "Check the experience requirement against your work history." };
  if (m.parts.preferences !== null && m.parts.preferences < 1)
    return { kind: "investigate", reason: "Check the location and terms against your preferences." };
  if (m.missing.length)
    return { kind: "prepare", reason: "Show evidence of " + skillLabel(m.missing[0]) + " before applying." };
  if (!m.met.length || m.fit < 60)
    return { kind: "investigate", reason: "Review the day-to-day work against your target role." };
  return { kind: "apply", reason: "You cover all listed required skills. No blocker surfaced in the details checked." };
}

export function inquiry(m: Match) {
  const question = studyAdvice(m.job.educationText)?.question ?? (m.job.minYears
    ? "Can relevant project work count toward the experience requirement?"
    : "Could you clarify the eligibility requirements and the skills you expect on day one?");
  return "Hello, I’m a 1337 student interested in the " + m.job.title + " opening. " + question + " Thank you.";
}
