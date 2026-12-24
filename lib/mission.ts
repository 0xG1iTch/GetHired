import { z } from "zod";
import { MAX_CITIES, onlyCities } from "./cities";
import { Preferences, Slug } from "./contracts";

export const Qualification = z.enum(["unknown", "none", "bachelor", "master"]);
export type Qualification = z.infer<typeof Qualification>;
export const Enrollment = z.enum(["unknown", "none", "other", "engineering-final", "masters-final", "masters-cs-final"]);
export type Enrollment = z.infer<typeof Enrollment>;
export const studyLabels: Record<Enrollment, string> = {
  unknown: "Prefer not to say", none: "Currently not enrolled", other: "1337 or another program",
  "engineering-final": "Final year of engineering school",
  "masters-final": "Final year of a master’s",
  "masters-cs-final": "Final year of a computer science master’s",
};
export const degreeLabels = {
  unknown: "Prefer not to say", none: "No bachelor’s or master’s",
  bachelor: "Bachelor’s / Bac+3", master: "Master’s or higher / Bac+5",
};
export const Cities = z.array(z.string().trim().min(1).max(80)).max(MAX_CITIES).transform(onlyCities);
export const Mission = Preferences.extend({
  pathId: Slug, qualification: Qualification, enrollment: Enrollment.optional(),
  cities: Cities,
  minMonthlyMad: z.number().int().positive().max(2147483647).nullable(),
}).strict();
export type Mission = z.infer<typeof Mission>;
export const Draft = z.object({ step: z.enum(["preferences","review"]), mission: Mission }).strict();
export type Draft = z.infer<typeof Draft>;
export const reasons = { field: "Wrong direction", city: "Location", education: "Degree requirement", other: "Other" };
