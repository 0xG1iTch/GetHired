// Shared contracts: the shapes and service signatures all three lanes build against.
// Change only through a PR that both other owners approve (TASKS.md, "Shared between us").
import { z } from "zod";

export const Id = z.string().min(1);
export const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const Field = z.enum(["backend", "frontend", "fullstack", "systems", "devops", "data-ai"]);
export const Engagement = z.enum(["internship", "job"]);
const Day = z.iso.date();

export const Viewer = z.object({ userId: z.uuid(), isReviewer: z.boolean(), has42: z.boolean() });

export const Connection = z.object({
  provider: z.enum(["github", "42"]),
  status: z.enum(["not-connected", "importing", "connected", "failed"]),
  login: z.string().nullable(),
});

// Profile
export const Project = z.object({
  id: Id,
  source: z.enum(["github", "42", "manual"]),
  name: z.string(),
  url: z.url().nullable(),
});
export const Evidence = z.object({
  id: Id,
  projectId: Id,
  skill: Slug,
  claim: z.string().max(300),
  sourceRef: z.string(), // file path, repo URL, 42 project slug, or "student-reported"
  status: z.enum(["proposed", "confirmed", "rejected"]), // only "confirmed" ever counts
});
export const CareerPath = z.object({
  id: Slug,
  field: Field,
  title: z.string(),
  coreSkills: z.array(Slug).min(1),
  tasks: z.array(Slug),
  relatedFields: z.array(Field),
});
export const PathSuggestion = z.object({
  pathId: Slug,
  label: z.enum(["strong", "tentative"]), // strong = at least two core skills confirmed
  evidenceIds: z.array(Id),
  uncertainty: z.string(),
  clarifyingQuestion: z.string().nullable(), // set when tentative
});
export const Preferences = z.object({
  engagement: Engagement, // hard filter, the rest are soft
  cities: z.array(z.string()),
  remoteOk: z.boolean(),
  startFrom: Day.nullable(),
  minMonthlyMad: z.number().int().positive().nullable(),
});

// Community
export const Company = z.object({ id: Slug, name: z.string(), aliases: z.array(z.string()), isFictional: z.boolean() });
export const Experience = z
  .object({
    id: Id,
    companyId: Slug,
    field: Field,
    engagement: Engagement,
    roleTitle: z.string(),
    year: z.number().int().min(2018),
    kind: z.enum(["work", "application"]),
    startedWork: z.boolean(),
    currentlyWorking: z.boolean(),
    stageReached: z.string().nullable(),
    outcome: z.enum(["started", "offer-not-started", "rejected", "no-reply", "withdrew", "pending"]),
    aggregateConsent: z.boolean(),
  })
  .refine((e) => e.startedWork === (e.kind === "work" && e.outcome === "started"), "startedWork must match kind and outcome")
  .refine((e) => !e.currentlyWorking || e.startedWork, "currentlyWorking needs startedWork");
// Below the threshold the count itself never leaves the service.
export const PlacementSummary = z.discriminatedUnion("visible", [
  z.object({ visible: z.literal(true), companyId: Slug, field: Field, count: z.number().int().min(3) }),
  z.object({ visible: z.literal(false), companyId: Slug, field: Field }),
]);
export const StoryStatus = z.enum(["draft", "submitted", "approved", "reported", "withdrawn"]);
export const StoryContent = z.object({
  applicationRoute: z.string().nullable(),
  stages: z.array(z.string()),
  themes: z.array(z.string()),
  assessmentFormat: z.string().nullable(),
  advice: z.string().nullable(),
});
// What readers get: approved, redacted, and with no author field.
export const PublicStory = StoryContent.extend({
  id: Id,
  revision: z.number().int().positive(),
  companyId: Slug,
  field: Field,
  engagement: Engagement,
  year: z.number().int(),
  kind: z.enum(["work", "application"]),
});

// Jobs
export const SourcePolicy = z.object({
  id: Slug,
  name: z.string(),
  scope: z.enum(["42", "morocco"]),
  allow: z.object({
    retrieve: z.boolean(),
    display: z.boolean(),
    store: z.boolean(),
    rank: z.boolean(),
    sendToModel: z.boolean(),
  }),
  permissionRef: z.string(),
  attribution: z.string(),
  reviewedOn: Day,
  retentionDays: z.number().int().positive().nullable(),
  isFictional: z.boolean(),
});
export const Job = z.object({
  id: Id,
  sourceId: Slug,
  companyId: Slug,
  title: z.string(),
  field: Field,
  engagement: Engagement,
  country: z.string().length(2).nullable(), // null = unknown, stays out of the Morocco pool
  city: z.string().nullable(),
  remote: z.enum(["no", "morocco-only", "wider", "unknown"]),
  requiredSkills: z.array(Slug),
  preferredSkills: z.array(Slug),
  tasks: z.array(Slug),
  educationText: z.string().nullable(),
  monthlyMad: z.number().int().positive().nullable(),
  startsOn: Day.nullable(),
  postedOn: Day,
  expiresOn: Day.nullable(),
  lastCheckedAt: z.iso.datetime(),
  applyUrl: z.url(),
  isFictional: z.boolean(),
});
const Part = z.number().min(0).max(1).nullable(); // null = category empty, left out and rescaled
export const Match = z.object({
  job: Job,
  eligibility: z.enum(["eligible", "needs-confirmation"]), // excluded jobs are never returned
  fit: z.number().min(0).max(100),
  band: z.number().int().min(0).max(20), // floor(fit / 5)
  parts: z.object({ path: Part, skills: Part, evidence: Part, preferences: Part }),
  met: z.array(z.object({ skill: Slug, evidenceIds: z.array(Id).min(1) })),
  missing: z.array(Slug),
  insufficientDetail: z.boolean(),
  placement: PlacementSummary,
  assessment: z.object({
    check: z.string().nullable(), tasks: z.array(Slug), preferred: z.array(Slug),
    projectCount: z.number().int().nonnegative(), combined: z.boolean(), fieldExperience: z.boolean(),
    timingConflict: z.boolean(), locationConflict: z.boolean(),
  }).optional(),
});
export const Practice = z.object({
  action: z.string(),
  why: z.string(),
  sources: z.array(z.object({ kind: z.enum(["story", "job"]), id: Id })).min(1),
});

// Chat: sent by the panel with every message; the server rechecks access to every ID.
export const ChatContext = z.object({
  selected: z.object({ kind: z.enum(["job", "company"]), id: Id }).nullable(),
  visibleJobIds: z.array(Id).max(50), // so "the second role" means the list the student saw
});

export type Viewer = z.infer<typeof Viewer>;
export type Connection = z.infer<typeof Connection>;
export type Project = z.infer<typeof Project>;
export type Evidence = z.infer<typeof Evidence>;
export type Field = z.infer<typeof Field>;
export type CareerPath = z.infer<typeof CareerPath>;
export type PathSuggestion = z.infer<typeof PathSuggestion>;
export type Preferences = z.infer<typeof Preferences>;
export type Company = z.infer<typeof Company>;
export type Experience = z.infer<typeof Experience>;
export type PlacementSummary = z.infer<typeof PlacementSummary>;
export type StoryContent = z.infer<typeof StoryContent>;
export type PublicStory = z.infer<typeof PublicStory>;
export type SourcePolicy = z.infer<typeof SourcePolicy>;
export type Job = z.infer<typeof Job>;
export type Match = z.infer<typeof Match>;
export type Practice = z.infer<typeof Practice>;
export type ChatContext = z.infer<typeof ChatContext>;

export class AppError extends Error {
  constructor(
    public code: "unauthenticated" | "forbidden" | "not-found" | "invalid" | "provider-unavailable" | "model-unavailable",
    message: string,
  ) {
    super(message);
  }
}

// Services. Screens and agent tools call these same functions. Every one takes the viewer and checks access itself.
export interface IdentityService {
  getViewer(): Promise<Viewer | null>;
  listConnections(v: Viewer): Promise<Connection[]>;
  listProjects(v: Viewer): Promise<Project[]>;
}
export interface EvidenceService {
  proposeEvidence(v: Viewer, projectId: string): Promise<Evidence[]>;
  listEvidence(v: Viewer): Promise<Evidence[]>;
  setEvidenceStatus(v: Viewer, evidenceId: string, status: "confirmed" | "rejected"): Promise<Evidence>;
}
export interface MatchingService {
  suggestPaths(v: Viewer): Promise<PathSuggestion[]>;
  findOpenings(v: Viewer, opts?: { scope?: "42" | "morocco"; sortByFitOnly?: boolean }): Promise<Match[]>;
  explainMatch(v: Viewer, jobId: string): Promise<Match>;
}
export interface CommunityService {
  getCompany(v: Viewer, companyId: string): Promise<Company>;
  getPlacementSummaries(companyIds: string[], field: Field): Promise<PlacementSummary[]>;
  getExperiences(v: Viewer, companyId: string, field?: Field): Promise<PublicStory[]>;
  suggestPractice(v: Viewer, jobId: string): Promise<Practice>;
}
