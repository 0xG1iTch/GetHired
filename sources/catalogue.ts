// Pure JSON catalogue importer (A5, SRC-20, SRC-23, SRC-27).
// Returns accepted jobs and rejected reasons without touching the database.
import { z } from "zod";
import { SourcePolicy, type Job } from "@/lib/contracts";
import { canStoreJob, type PolicyRejectReason } from "./policy";

export type RejectedEntry = {
  jobId: string | null;
  reason: PolicyRejectReason;
};

export type ImportResult = {
  accepted: Job[];
  rejected: RejectedEntry[];
};

export const CatalogueFileSchema = z.object({
  sources: z.array(SourcePolicy),
  jobs: z.array(z.unknown()),
});

export function importCatalogue(
  rawCatalogue: unknown,
  opts?: { today?: string },
): ImportResult {
  const parsed = CatalogueFileSchema.parse(rawCatalogue);
  const policies = new Map(parsed.sources.map((source) => [source.id, source]));

  const acceptedById = new Map<string, Job>();
  const rejected: RejectedEntry[] = [];

  for (const rawJob of parsed.jobs) {
    const decision = canStoreJob(rawJob, policies, opts);
    if (!decision.ok) {
      rejected.push({ jobId: decision.jobId, reason: decision.reason });
      continue;
    }
    // Idempotent dedupe by stable job ID (SRC-27).
    acceptedById.set(decision.job.id, decision.job);
  }

  return {
    accepted: [...acceptedById.values()],
    rejected,
  };
}
