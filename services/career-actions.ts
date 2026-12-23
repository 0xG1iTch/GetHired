import { CareerChange } from "@/lib/career";
import { AppError, type Viewer } from "@/lib/contracts";
import { allowedSkills } from "./paths";
import { listJobs } from "./jobs";
import { requireIdentitySession, databaseFailure } from "./identity/session";

// Explicit user actions only. No agent tool imports this module.
export async function changeCareer(viewer: Viewer, input: unknown) {
  const parsed = CareerChange.safeParse(input);
  if (!parsed.success) throw new AppError("invalid","Invalid career change.");
  const change = parsed.data;
  const { client, user } = await requireIdentitySession(viewer);
  const user_id = user.id;
  if (change.action === "consent") {
    const result = await client.from("experiences").update({aggregate_consent:change.enabled})
      .eq("user_id",user_id).eq("id",change.experienceId).select("id").maybeSingle();
    databaseFailure(result.error);
    if (!result.data) throw new AppError("not-found","Experience unavailable.");
    return;
  }
  if (change.action === "goal") {
    if (change.goal && !allowedSkills.has(change.goal.skill)) throw new AppError("invalid","Unknown skill.");
    const table = client.from("career_goals");
    const result = change.goal ? await table.upsert({ user_id, skill: change.goal.skill, target_day: change.goal.targetDay })
      : await table.delete().eq("user_id",user_id);
    return databaseFailure(result.error);
  }
  const table = client.from("career_decisions");
  if (change.action === "forget") {
    return databaseFailure((await table.delete().eq("user_id",user_id).eq("job_id",change.jobId)).error);
  }
  const visible = new Set((await listJobs(viewer)).map(j => j.id));
  const ids = change.action === "track" ? [change.decision.jobId] : change.jobIds;
  if (ids.some(id => !visible.has(id))) throw new AppError("not-found","Listing unavailable.");
  if (change.action === "acknowledge") {
    // Seeing a recommendation must never overwrite an existing application.
    return databaseFailure((await table.upsert([...new Set(ids)].map(job_id => ({ user_id, job_id, stage:"seen" })),
      { onConflict:"user_id,job_id", ignoreDuplicates:true })).error);
  }
  const { jobId, stage, followUp } = change.decision;
  databaseFailure((await table.upsert({ user_id, job_id:jobId, stage, follow_up:followUp },
    { onConflict:"user_id,job_id" })).error);
}
