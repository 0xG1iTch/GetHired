// Y2: words and company lookup shared by the experience form (browser) and services/experiences.ts (server).
import type { Company, Experience, Field } from "@/lib/contracts";

export const fieldLabels: Record<Field, string> = {
  backend: "Backend engineering",
  frontend: "Frontend engineering",
  fullstack: "Full-stack engineering",
  systems: "Systems programming",
  devops: "DevOps and infrastructure",
  "data-ai": "Data and AI",
};
export const stages = ["Applied", "Test or assignment", "Interview", "Offer"] as const;
export const applicationOutcomes = ["pending", "no-reply", "rejected", "withdrew", "offer-not-started"] as const;
export const outcomeLabels: Record<Experience["outcome"], string> = {
  started: "Started work",
  pending: "Still waiting",
  "no-reply": "No reply",
  rejected: "Rejected",
  withdrew: "I withdrew",
  "offer-not-started": "Got an offer, didn't start",
};

const normalize = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

/** Exact name or alias only. The student confirms the result, so a near miss is never guessed (UX-17). */
export function findCompany(name: string, companies: Company[]): Company | undefined {
  const typed = normalize(name);
  return companies.find((c) => [c.name, ...c.aliases].some((known) => normalize(known) === typed));
}
