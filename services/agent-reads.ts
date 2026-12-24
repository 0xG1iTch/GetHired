// M5, ARCH-20/23/28/30: shared read guards; tools cannot elevate permissions.
import { opportunityAdvice } from "@/lib/opportunity-advice";
import { skillLabel } from "@/lib/skills";
import { asks, rolesAsked } from "@/lib/market";
import { recentOffers } from "./market";
import { emailRoute } from "@/lib/apply";
import { searchStories } from "./story-search";
import { AppError, ChatContext, Company, Match, PublicStory, type SourcePolicy, type Viewer } from "@/lib/contracts";
import { z } from "zod";
import { suggestNextSkills } from "./recommendations";
import { matching } from "./matching";
import { community } from "./community";
import { identity } from "./identity";
import { evidence } from "./evidence";
import { prepareRole } from "./preparation";
import { sourcePolicies } from "./jobs";
import { liveFirst } from "./ranking";
import { provisional } from "@/lib/fit";
export const JobReference = z.object({ jobId: z.string().min(1).max(200).optional(), ordinal: z.number().int().min(1).max(50).optional() })
  .strict().refine(r => !(r.jobId && r.ordinal), "Use either jobId or ordinal.");
export type JobReference = z.infer<typeof JobReference>;
export async function validatedContext(viewer: Viewer, raw: ChatContext): Promise<ChatContext> {
  const context = ChatContext.parse(raw);
  if (!context.selected && !context.visibleJobIds.length) return context;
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
  const confirmed = rows.filter(e => e.status === "confirmed");
  const supported = new Set(confirmed.map(e => e.projectId));
  return { projects: projects.filter(p => supported.has(p.id)).map(({ id, name, source }) => ({ id, name, source })), evidence: confirmed };
}
/** null = not scored: the listing names no required skills. The model must never see a number for it. */
const scored = (match: Match) => match.insufficientDetail ? null : match.fit;
export async function modelMatch(viewer: Viewer, raw: Match, policies?: SourcePolicy[], names?: Map<string, string>) {
  const match = Match.parse(raw); // strips accidental private/suppressed fields
  const policy = (policies ?? await sourcePolicies(viewer)).find(p => p.id === match.job.sourceId);
  if (!policy?.allow.sendToModel) return { jobId: match.job.id, fit: scored(match) };
  let companyName = names?.get(match.job.companyId) ?? match.job.companyId;
  if (!names) try { companyName = Company.parse(await community.getCompany(viewer, match.job.companyId)).name; } catch { /* Company integration pending; keep its public ID. */ }
  return {
    jobId: match.job.id, title: match.job.title, companyId: match.job.companyId, companyName,
    field: match.job.field, engagement: match.job.engagement, city: match.job.city,
    // Said, never quoted or judged: the student reads the wording on the offer's page (PROD-14).
    advice: opportunityAdvice(match), namesStudyLevel: match.job.educationText !== null, fit: scored(match), band: match.band, provisional: provisional(match),
    requiredSkills: match.job.requiredSkills, tasks: match.job.tasks, evidence: match.met, attribution: policy.attribution,
    metSkills: match.met.map(m => m.skill), missingSkills: match.missing,
    insufficientDetail: match.insufficientDetail, placement: match.placement,
    postedOn: match.job.postedOn, lastCheckedAt: match.job.lastCheckedAt, applyUrl: emailRoute(match.job.applyUrl) ? null : match.job.applyUrl, // an address stays on the page, next to the guide
    yearsOfExperienceAsked: match.job.minYears ?? null, fitLimit: match.experience?.limit ?? null,
    sourceId: match.job.sourceId, isFictional: match.job.isFictional,
    sources: [{ kind: "job" as const, id: match.job.id, href: `/opportunities/${encodeURIComponent(match.job.id)}` }],
  };
}
export async function modelOpenings(viewer: Viewer, opts: { scope?: "42" | "morocco"; sortByFitOnly?: boolean }) {
  const matches = liveFirst(await matching.findOpenings(viewer, opts));
  const policies = await sourcePolicies(viewer);
  const visible = matches.slice(0, 50);
  const ids = new Set(visible.filter(m => policies.some(p => p.id === m.job.sourceId && p.allow.sendToModel)).map(m => m.job.companyId));
  const names = new Map<string,string>();
  await Promise.allSettled([...ids].map(async id => names.set(id, (await community.getCompany(viewer, id)).name)));
  const allowed = visible.filter(m => policies.some(p => p.id === m.job.sourceId && p.allow.sendToModel));
  const nextSkills = allowed.length ? await suggestNextSkills(viewer, allowed).catch(() => null) : [];
  const companies = [...Map.groupBy(allowed, m => m.job.companyId)].map(([companyId, roles]) =>
    ({ companyId, name: names.get(companyId), bestJobId: roles[0].job.id, isFictional: roles[0].job.isFictional }));
  return { ...(opts.scope === "42" ? { intra: true } : {}), openings: await Promise.all(visible.map(m => modelMatch(viewer, m, policies, names))), nextSkills, companies };
}
/** Where a plan starts: the best role with details. */
export const startingRole = <T extends { title?: string; insufficientDetail?: boolean }>(openings: readonly T[]): T | undefined => openings.find(o => o.title && !o.insufficientDetail);
export async function modelExplanation(viewer: Viewer, ref: JobReference, context: ChatContext) {
  return modelMatch(viewer, await matching.explainMatch(viewer, resolveJobReference(ref, context)));
}
export async function modelPractice(viewer: Viewer, ref: JobReference, context: ChatContext) {
  const id = resolveJobReference(ref, context);
  const match = await matching.explainMatch(viewer, id);
  const policy = (await sourcePolicies(viewer)).find(p => p.id === match.job.sourceId);
  if (!policy?.allow.sendToModel) return { jobId: id, fit: scored(match) };
  return (await prepareRole(viewer, match)).practice;
}
export async function modelCompany(viewer: Viewer, companyId: string) {
  await verifiedViewer(viewer);
  const found = Company.parse(await community.getCompany(viewer, companyId)), lately = found.isFictional ? [] : await recentOffers(viewer, companyId).catch(() => []);
  return { ...found, asksForLately: lately.length ? { offersCounted: lately.length, kindsOfWork: rolesAsked(lately).slice(0, 6).map(({ role, offers }) => ({ role: role.title, offers })), skills: asks(lately).slice(0, 10).map(({ skill, offers }) => ({ skill: skillLabel(skill), offers })) } : null };
}
export async function modelExperiences(viewer: Viewer, companyId: string, field?: PublicStory["field"]) {
  await verifiedViewer(viewer);
  return z.array(PublicStory).parse(await community.getExperiences(viewer, companyId, field));
}
export async function modelStorySearch(viewer: Viewer, question: string) {
  await verifiedViewer(viewer);
  return searchStories(viewer, question);
}

async function verifiedViewer(viewer: Viewer) {
  const actual = await identity.getViewer();
  if (!actual) throw new AppError("unauthenticated", "Sign in to continue.");
  if (actual.userId !== viewer.userId) throw new AppError("forbidden", "Account unavailable.");
}
