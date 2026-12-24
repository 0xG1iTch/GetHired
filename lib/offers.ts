// Offers students add. Private first, public only after a reviewer checks them.
import type { Job } from "./contracts";
import { roleOfOffer } from "./roles";
import { knownSkills } from "./skills";

// Words any office job can ask for. On their own they say nothing about a tech role.
const office: ReadonlySet<string> = new Set(["excel", "agile", "erp", "sap", "salesforce", "odoo", "servicenow", "statistics", "automation", "database-queries", "windows", "microsoft-365", "jira"]);
export const isOffice = (skill: string) => office.has(skill);
/** Only tech offers can be shared: the title is one of our roles, or the listing asks for a technical skill we know. Private ones can be anything. */
export const isTechOffer = (job: Pick<Job, "title" | "field" | "requiredSkills" | "tasks">): boolean =>
  roleOfOffer(job) !== null || [...job.requiredSkills, ...job.tasks].some((skill) => knownSkills.has(skill) && !office.has(skill));
export const notTech = "We share only tech offers. Add the technical skills this listing asks for, or keep it for yourself.";
export const OWN_SOURCE = "my-offers";
export const SHARED_SOURCE = "added-by-students";
export const offerRefusals = ["The link doesn't open this offer", "The offer is closed", "It isn't in Morocco", "The details don't match the listing", "We already have it", "It doesn't look like a real job", "It isn't a tech role"] as const;
export const companyRefusals = ["We can't find this company", "It isn't a company", "It doesn't hire in Morocco", "The link doesn't open its site"] as const;
/** Usual words for a company's sector. Someone may write another one. */
export const sectors = ["IT services", "Software and startups", "Software and security", "Consulting", "Engineering", "Telecom and networks", "Finance and payments", "Automotive and industry", "Aerospace", "Energy and environment", "Construction and property", "Food and agriculture", "Mining and materials", "Retail and consumer",
  "Health", "Research and education", "Media", "Public services", "Transport and logistics", "Travel and hotels", "Customer service centres", "Recruitment"] as const;
export type Submission = { status: "private" | "waiting" | "published" | "refused"; reason: string | null };
/** For these offers we know the day a student added them, not the day the employer posted them. */
export const byStudent = (sourceId: string) => sourceId === OWN_SOURCE || sourceId === SHARED_SOURCE;
