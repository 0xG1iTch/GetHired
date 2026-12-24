// ARCH-20/44: caller identity is checked even when services receive a Viewer argument.
import { AppError, type Viewer } from "@/lib/contracts";
import { getSessionClient } from "./client";
import { heldSession } from "./held";

export async function requireIdentitySession(viewer: Viewer) {
  const now = heldSession();
  if (now) { // signed in with a token, already checked
    if (now.user.id !== viewer.userId) throw new AppError("forbidden", "This account is not available.");
    return now;
  }
  const client = await getSessionClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new AppError("unauthenticated", "Sign in to continue.");
  if (data.user.id !== viewer.userId) throw new AppError("forbidden", "This account is not available.");
  return { client, user: data.user };
}

export function databaseFailure(error: { code?: string } | null) {
  if (!error) return;
  console.error("database", error.code ?? "no code"); // the code only: a message can quote the student's data
  throw new AppError("provider-unavailable", "Could not save or load your data. Try again.");
}
