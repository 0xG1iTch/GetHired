// Owner: Aymane. A student can leave and take everything with them. The database cascades from the account to every record.
import { AppError, type Viewer } from "@/lib/contracts";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export async function deleteAccount(viewer: Viewer): Promise<void> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("experiences").select("company_id").eq("user_id", user.id);
  databaseFailure(error);
  const admin = importClient();
  const removed = await admin.auth.admin.deleteUser(user.id);
  if (removed.error) throw new AppError("provider-unavailable", "Could not delete your account. Try again.");
  // Companies only this student typed go too. The foreign key keeps any that are still in use.
  for (const id of new Set((data ?? []).map((row) => row.company_id as string)))
    await admin.from("companies").delete().eq("id", id).eq("reviewed", false);
  await client.auth.signOut({ scope: "local" }); // clears the cookies; the session itself is already gone
}
