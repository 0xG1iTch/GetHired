import { z } from "zod";
import { MAX_CITIES, onlyCities } from "./cities";
import { Preferences, Slug } from "./contracts";

// No longer asked or used since a degree stopped affecting the search (PROD-14). Kept so saved missions still open.
export const Qualification = z.enum(["unknown", "none", "bachelor", "master"]);
export type Qualification = z.infer<typeof Qualification>;
export const Cities = z.array(z.string().trim().min(1).max(80)).max(MAX_CITIES).transform(onlyCities);
export const Mission = Preferences.extend({
  pathId: Slug, qualification: Qualification,
  cities: Cities,
  minMonthlyMad: z.number().int().positive().max(2147483647).nullable(),
}).strict();
export type Mission = z.infer<typeof Mission>;
export const Draft = z.object({ step: z.enum(["preferences","review"]), mission: Mission }).strict();
export type Draft = z.infer<typeof Draft>;
export const reasons = { field: "Wrong direction", city: "Location", education: "Degree requirement", other: "Other" };
