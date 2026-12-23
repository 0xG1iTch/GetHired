// Daily AI limits (ARCH-74). The numbers and the counting live in the database: take_ai_turn.
import type { Viewer } from "@/lib/contracts";
import { databaseFailure, requireIdentitySession } from "./identity/session";

/** Counts one AI use. False means today's limit is reached. */
export async function takeAiTurn(viewer: Viewer, kind: "question" | "extraction"): Promise<boolean> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("take_ai_turn", { for_kind: kind });
  databaseFailure(error);
  return data === true;
}
