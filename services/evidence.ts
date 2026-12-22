// Owner: Mohamed. STUB on fictional data until M3. Nothing is saved.
import { evidence as rows } from "@/fixtures/demo";
import { AppError, type EvidenceService } from "@/lib/contracts";

export const evidence: EvidenceService = {
  proposeEvidence: async (_viewer, projectId) => rows.filter((e) => e.projectId === projectId && e.status === "proposed"),
  listEvidence: async () => rows,
  setEvidenceStatus: async (_viewer, evidenceId, status) => {
    const row = rows.find((e) => e.id === evidenceId);
    if (!row) throw new AppError("not-found", "Evidence not available");
    return { ...row, status };
  },
};
