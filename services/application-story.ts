// UX-88: a tracked application with a result becomes the start of a story. Read from the student's own rows, never from the address.
import type { Engagement, Field, Viewer } from "@/lib/contracts";
import type { Stage } from "@/lib/career";
import type { applicationOutcomes } from "@/lib/experience";
import type { z } from "zod";
import { listMyExperiences } from "./experiences";
import { databaseFailure, requireIdentitySession } from "./identity/session";

/** Accepting an offer isn't starting work, so it never says so (PROD-03, UX-16). */
const outcomes: Partial<Record<z.infer<typeof Stage>, (typeof applicationOutcomes)[number]>> = {
  interview: "pending", offer: "offer-not-started", accepted: "offer-not-started", rejected: "rejected", withdrawn: "withdrew",
};
type Row = { job_id: string; stage: z.infer<typeof Stage>; jobs: { title: string; field: Field; engagement: z.infer<typeof Engagement>; company_id: string; companies: { name: string } | null } | null };

/** The tracked offers with a result, at companies the student has not written about yet. */
export async function offersToTell(viewer: Viewer) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("career_decisions").select("job_id,stage,jobs(title,field,engagement,company_id,companies(name))")
    .eq("user_id", user.id).in("stage", Object.keys(outcomes));
  databaseFailure(error);
  if (!data?.length) return [];
  const told = new Set((await listMyExperiences(viewer)).filter((e) => e.story.label).map((e) => e.companyId));
  return (data as unknown as Row[]).flatMap(({ job_id, stage, jobs: job }) => !job?.companies || told.has(job.company_id) ? [] : [{
    jobId: job_id, company: job.companies.name, field: job.field, engagement: job.engagement, role: job.title.slice(0, 100), outcome: outcomes[stage]!,
  }]);
}
