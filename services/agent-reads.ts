// M5, ARCH-20/23/28/30: shared read guards; tools cannot elevate permissions.
import { AppError, ChatContext, Company, Match, PublicStory, Practice, type Viewer } from "@/lib/contracts";
import { z } from "zod";
import { matching } from "./matching";
import { community } from "./community";
import { identity } from "./identity";
import { evidence } from "./evidence";
import { sourcePolicies } from "./jobs";
export const JobReference = z.object({ jobId: z.string().min(1).max(200).optional(), ordinal: z.number().int().min(1).max(50).optional() })
  .strict().refine(r => !(r.jobId && r.ordinal), "Use either jobId or ordinal.");
export type JobReference = z.infer<typeof JobReference>;
export async function validatedContext(viewer: Viewer, raw: ChatContext): Promise<ChatContext> {
  const context = ChatContext.parse(raw);
  const allowed = new Set((await matching.findOpenings(viewer)).map(m => m.job.id));
  if (context.visibleJobIds.some(id => !allowed.has(id))) throw new AppError("not-found", "Page context is no longer available. Refresh the shortlist.");
  if (new Set(context.visibleJobIds).size !== context.visibleJobIds.length) throw new AppError("invalid", "Duplicate roles in page context.");
  if (context.selected?.kind === "job" && !allowed.has(context.selected.id)) throw new AppError("not-found", "Selected role is no longer available.");
  if (context.selected?.kind === "company") await community.getCompany(viewer, context.selected.id);
  return context;
}
export function resolveJobReference(raw: JobReference, context: ChatContext): string {
  const input = JobReference.parse(raw);
  const id = input.jobId ?? (input.ordinal ? context.visibleJobIds[input.ordinal - 1] : context.selected?.kind === "job" ? context.selected.id : undefined);
  if (!id) throw new AppError("invalid", "Select a role or open a shortlist first.");
  return id;
}
export async function profileEvidence(viewer: Viewer) {
  const [projects, rows] = await Promise.all([identity.listProjects(viewer), evidence.listEvidence(viewer)]);
  return { projects, evidence: rows.filter(e => e.status === "confirmed") };
}
export async function modelMatch(viewer: Viewer, raw: Match) {
  const match = Match.parse(raw); // strips accidental private/suppressed fields
  const policy = (await sourcePolicies(viewer)).find(p => p.id === match.job.sourceId);
  if (!policy?.allow.sendToModel) return { jobId: match.job.id, fit: match.fit };
  let companyName = match.job.companyId;
  try { companyName = Company.parse(await community.getCompany(viewer, match.job.companyId)).name; } catch { /* Company integration pending; keep its public ID. */ }
  return {
    jobId: match.job.id, title: match.job.title, companyId: match.job.companyId, companyName,
    field: match.job.field, engagement: match.job.engagement, city: match.job.city,
    eligibility: match.eligibility, fit: match.fit, band: match.band,
    metSkills: match.met.map(m => m.skill), missingSkills: match.missing,
    insufficientDetail: match.insufficientDetail, placement: match.placement,
    postedOn: match.job.postedOn, lastCheckedAt: match.job.lastCheckedAt, applyUrl: match.job.applyUrl,
    sourceId: match.job.sourceId, isFictional: match.job.isFictional,
    sources: [{ kind: "job" as const, id: match.job.id, href: `/opportunities/${encodeURIComponent(match.job.id)}` }],
  };
}
export async function modelOpenings(viewer: Viewer, opts: { scope?: "42" | "morocco"; sortByFitOnly?: boolean }) {
  const matches = await matching.findOpenings(viewer, opts);
  return { openings: await Promise.all(matches.slice(0, 50).map(m => modelMatch(viewer, m))) };
}
export async function modelExplanation(viewer: Viewer, ref: JobReference, context: ChatContext) {
  return modelMatch(viewer, await matching.explainMatch(viewer, resolveJobReference(ref, context)));
}
export async function modelPractice(viewer: Viewer, ref: JobReference, context: ChatContext) {
  const id = resolveJobReference(ref, context);
  const match = await matching.explainMatch(viewer, id);
  const policy = (await sourcePolicies(viewer)).find(p => p.id === match.job.sourceId);
  if (!policy?.allow.sendToModel) return { jobId: id, fit: match.fit };
  // Revalidate approved stories on each request. Never forward stale cached citations.
  if (match.job.isFictional) {
    try {
      const practice = Practice.parse(await community.suggestPractice(viewer, id));
      const stories = await community.getExperiences(viewer, match.job.companyId, match.job.field);
      if (practice.sources.every(s => s.kind === "job" ? s.id === id : stories.some(story => story.id === s.id))) {
        return { ...practice, isFictional: true, sources: practice.sources.map(s => ({ ...s, href: s.kind === "job" ? `/opportunities/${encodeURIComponent(id)}` : `/opportunities/${encodeURIComponent(id)}#story-${encodeURIComponent(s.id)}` })) };
      }
    } catch { /* Model-free listing fallback while Y6 is unavailable. */ }
  }
  return { action: match.missing[0] ? `Practise ${match.missing[0]} in a small project.` : "Prepare a concrete example of your work for the listed tasks.",
    why: "Based on the employer's listing, not a prediction of its interview.", isFictional: match.job.isFictional,
    sources: [{ kind: "job" as const, id, href: `/opportunities/${encodeURIComponent(id)}` }] };
}
export async function modelCompany(viewer: Viewer, companyId: string) {
  await verifiedViewer(viewer);
  return Company.parse(await community.getCompany(viewer, companyId));
}
export async function modelExperiences(viewer: Viewer, companyId: string, field?: PublicStory["field"]) {
  await verifiedViewer(viewer);
  return z.array(PublicStory).parse(await community.getExperiences(viewer, companyId, field));
}

async function verifiedViewer(viewer: Viewer) {
  const actual = await identity.getViewer();
  if (!actual) throw new AppError("unauthenticated", "Sign in to continue.");
  if (actual.userId !== viewer.userId) throw new AppError("forbidden", "Account unavailable.");
}
