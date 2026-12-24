import { CareerChange } from "@/lib/career";
import { AppError, type Viewer } from "@/lib/contracts";
import { allowedSkills } from "./paths";
import { listJobs } from "./jobs";
import { requireIdentitySession, databaseFailure } from "./identity/session";

/** "all" is the one button under the CV: it names the number, the years, the type and the skills in its own text (UX-98). */
const consents = (what: "count" | "skills" | "history" | "all", on: boolean) => ({
  ...((what === "count" || what === "all") && {aggregate_consent:on}), ...((what === "skills" || what === "all") && {skills_consent:on}), ...((what === "history" || what === "all") && {history_consent:on}),
});

// Explicit user actions only. No agent tool imports this module.
export async function changeCareer(viewer: Viewer, input: unknown, operationId?: string) {
  const parsed = CareerChange.safeParse(input);
  if (!parsed.success) throw new AppError("invalid","Invalid career change.");
  const change = parsed.data;
  const { client, user } = await requireIdentitySession(viewer);
  const user_id = user.id;
  const once = async () => {
    const result = await client.rpc("save_career_once", {operation_id:operationId,change_data:change});
    databaseFailure(result.error);
  };
  if (change.action === "consent") {
    const result = await client.from("experiences").update(consents(change.what, change.enabled))
      .eq("user_id",user_id).eq("id",change.experienceId).select("id").maybeSingle();
    databaseFailure(result.error);
    if (!result.data) throw new AppError("not-found","Experience unavailable.");
    return;
  }
  if (change.action === "goal") {
    if (change.goal && !allowedSkills.has(change.goal.skill)) throw new AppError("invalid","Unknown skill.");
    if (operationId) return once();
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
  if (operationId) return once();
  const { jobId, stage, followUp } = change.decision;
  databaseFailure((await table.upsert({ user_id, job_id:jobId, stage, follow_up:followUp, dismissal_reason:null },
    { onConflict:"user_id,job_id" })).error);
}

export async function skipRole(viewer: Viewer, jobId: string, reason: string) {
  const { client, user } = await requireIdentitySession(viewer);
  if (!["field","city","education","other"].includes(reason) ||
      !(await listJobs(viewer)).some(j => j.id === jobId)) throw new AppError("invalid","Role unavailable.");
  // A stale card must never overwrite a tracked application.
  const result = await client.from("career_decisions").upsert({
    user_id:user.id, job_id:jobId, stage:"dismissed", dismissal_reason:reason,
  }, { onConflict:"user_id,job_id", ignoreDuplicates:true }).select("job_id").maybeSingle();
  databaseFailure(result.error);
  if (!result.data) throw new AppError("invalid","This role has already been handled.");
}

export async function restoreRole(viewer: Viewer, id: string) {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("career_decisions").delete().eq("user_id",user.id)
    .eq("job_id",id).eq("stage","dismissed").select("job_id").maybeSingle();
  databaseFailure(error);
  if (!data) throw new AppError("not-found","That role is no longer skipped.");
}
