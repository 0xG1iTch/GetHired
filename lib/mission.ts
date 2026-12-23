import { z } from "zod";
import { Preferences, Slug } from "./contracts";

export const Qualification = z.enum(["unknown", "none", "bachelor", "master"]);
export type Qualification = z.infer<typeof Qualification>;
export const degreeLabels = {
  unknown: "Prefer not to say", none: "No bachelor’s or master’s",
  bachelor: "Bachelor’s / Bac+3", master: "Master’s or higher / Bac+5",
};
export const Mission = Preferences.extend({
  pathId: Slug, qualification: Qualification,
  cities: z.array(z.string().trim().min(1).max(80)).max(10),
  minMonthlyMad: z.number().int().positive().max(2147483647).nullable(),
}).strict();
export type Mission = z.infer<typeof Mission>;
export const Draft = z.object({ step: z.enum(["preferences","review"]), mission: Mission }).strict();
export type Draft = z.infer<typeof Draft>;
export const reasons = { field: "Wrong direction", city: "Location", education: "Degree requirement", other: "Other" };

export const skillLabel = (s:string) => ({"http":"HTTP","rest-api":"REST APIs","sql":"SQL","docker":"Docker","cpp":"C++","c":"C","linux":"Linux"} as Record<string,string>)[s] ?? s.replaceAll("-"," ");
