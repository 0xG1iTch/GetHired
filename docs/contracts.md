# GetHired contracts and shared schemas (normative)

> **Hackathon scope:** what we build by 24 Dec, who builds it and what waits is in [TASKS.md](../TASKS.md). Where this document asks for more, or differs, TASKS.md wins until the submission.

[Product overview](../README.md) · [Architecture](architecture.md) · [UI and UX](ui-ux.md) · [Job sourcing](job-sourcing.md) · [Build plan](implementation-plan.md)

### Agent shortlist and eligibility (ARCH-30, ARCH-38–42, PROD-14)

Apply `20261224030000_enrollment.sql` before serving this version. The optional mission field `enrollment` accepts `unknown`, `none`, `other`, `engineering-final`, `masters-final` and `masters-cs-final`. Existing profiles default to unknown. Only approval changes the active value.

The optional `Match.assessment` holds a nullable check reason, confirmed task and preferred skill lists, relevant project count, combined contributions, previous work in the field and timing/location conflicts. The model receives permitted check descriptions and evidence summaries. Keep personal work records and the field experience flag out of model messages. Restricted jobs still expose only ID and fit to the model.

The agent prioritizes eligible roles before unresolved conditions, then fewer conflicts, higher five-point fit bands, visible same-field hiring history, stronger evidence and fewer gaps. The base catalogue score and order remain unchanged. Fit-only searches preserve fit order. The prototype shortlist requires at least 30 points, one confirmed required skill and either one third of required skills or two hits. Unrelated fields require at least half. Students can always inspect weaker matches in Live offers.

**Purpose** — this document freezes the shapes and interfaces between owners, services, agent tools and UI components. Teams build in parallel against these contracts and fixtures, not against unfinished code.
**Status** — the hackathon shapes are code in [`lib/contracts.ts`](../lib/contracts.ts); build against that file. After the hackathon, the Zod schemas in `lib/contracts/` become the machine-readable source of truth and MUST match this document.
**Conventions** — [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) keywords apply. Requirement IDs use the prefix `CON`. Requirements in other documents are referenced by ID (`ARCH-nn`, `SRC-nn`, `UX-nn`, `PLAN-nn`).

---

## 1. Contract rules (normative)

| ID | Requirement |
|---|---|
| CON-01 | Every boundary (HTTP route, tool call, service call, event, fixture) MUST validate input and output with the shared Zod schema. Unknown fields MUST be rejected on inputs; parsers MUST NOT silently strip them. |
| CON-02 | Data MUST travel in the direction `app/` → `services/` and `agent/` → `services/`. No schema may import another layer's runtime code. Schemas are pure data definitions in `lib/contracts/`. |
| CON-03 | A shared shape MUST NOT change silently. A change MUST update this document, the Zod schema, the matching fixtures and the change note in the same change. Owners of consumers MUST review it. |
| CON-04 | Optional fields that are unknown MUST be `null` or absent, never a guessed value. Display code MUST show an unknown state (ARCH-46). |
| CON-05 | Public/read schemas MUST NOT include private fields. `PublicStory` MUST NOT contain `ownerId`, reviewer identity, emails or raw drafts. `CompanySummary` MUST NOT contain raw contributor IDs or hidden counts. |
| CON-06 | Services MUST compute scores, counts, suppression, ranking and redaction. UI components and the agent MUST display returned values and MUST NOT recompute them (ARCH-16, ARCH-40). |
| CON-07 | Every read result MUST carry stable entity IDs and provenance. Chat messages MUST store entity IDs, never copied story or job text (ARCH-31). |
| CON-08 | Tests MUST validate every fixture against its schema in CI. A fixture that no longer parses is a build failure. |

### 1.1 IDs, dates and URLs

| Type | Rule |
|---|---|
| ID | Lowercase `<prefix>_<26-char lowercase Crockford ULID>`, for example `cmp_01jf3k8w6z9m2q4r7t8v0x1y2z`. IDs are opaque and never reused. |
| Timestamp | RFC 3339 UTC string with `Z` suffix, for example `2026-12-22T16:41:00Z`. |
| Date only | RFC 3339 full date `YYYY-MM-DD`, used for policy review dates and deadlines. |
| URL | Absolute `http` or `https` URI per RFC 3986. Other schemes MUST be rejected. |
| Country | ISO 3166-1 alpha-2 code, for example `MA`. |
| Calendar year | Integer, for example `2026`. The placement window is `[currentYear - 2, currentYear]` in UTC. |

ID prefixes: `usr` user, `prf` profile, `idn` identity, `prj` project, `evd` evidence, `fld` career path and field (one shared ID), `cmp` company, `exp` experience, `std` story draft, `stv` story version, `rep` report, `src` source, `job` job, `cvs` conversation, `msg` message. Field IDs use `fld_[a-z0-9_]+`. Skill IDs use `sk_[a-z0-9_]+`.

---

## 2. Primitives

```ts
// lib/contracts/primitives.ts — field names and rules are normative; use the pinned Zod API surface.
import { z } from "zod";

const ULID_BODY = "[0-9a-hjkmnp-tv-z]{26}";
export const id = <T extends string>(prefix: string) =>
  z.string().regex(new RegExp(`^${prefix}_${ULID_BODY}$`)).brand<T>();

export const UserId = id<"UserId">("usr");
export const ProfileId = id<"ProfileId">("prf");
export const IdentityId = id<"IdentityId">("idn");
export const ProjectId = id<"ProjectId">("prj");
export const EvidenceId = id<"EvidenceId">("evd");
export const CompanyId = id<"CompanyId">("cmp");
export const ExperienceId = id<"ExperienceId">("exp");
export const StoryDraftId = id<"StoryDraftId">("std");
export const StoryVersionId = id<"StoryVersionId">("stv");
export const ReportId = id<"ReportId">("rep");
export const SourceId = id<"SourceId">("src");
export const JobId = id<"JobId">("job");
export const ConversationId = id<"ConversationId">("cvs");
export const MessageId = id<"MessageId">("msg");

export const FieldId = z.string().regex(/^fld_[a-z0-9_]+$/).brand<"FieldId">();
export const SkillId = z.string().regex(/^sk_[a-z0-9_]+$/).brand<"SkillId">();
export const PathId = FieldId; // a career path is identified by its field

export const Timestamp = z.string().datetime().brand<"Timestamp">(); // UTC, Z suffix
export const DateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).brand<"DateOnly">();
export const Year = z.number().int().min(1980).max(2100);
export const HttpUrl = z.string().url().refine((u) => /^https?:\/\//i.test(u));
export const CountryCode = z.string().regex(/^[A-Z]{2}$/);
export const Locale = z.enum(["en", "fr"]);

export const RoleType = z.enum(["internship", "junior_job"]);
export const EngagementType = z.enum(["internship", "job"]);
export const GeographyPool = z.enum(["network_42", "morocco_external"]);
export const RemoteScope = z.enum(["onsite", "hybrid", "remote", "unknown"]);
export const RemoteRestriction = z.enum(["worldwide", "mena", "morocco_only", "other", "unknown"]);
export const JobAvailability = z.enum(["active", "expired", "removed", "unknown"]);
export const Stage = z.enum(["applied", "screening", "assessment", "interview", "offer", "started"]);
export const Outcome = z.enum([
  "waiting", "no_reply", "rejected", "withdrew",
  "offer_received", "offer_declined", "started_work",
]);
export const ActorRole = z.enum(["student", "reviewer", "worker"]);
export const Actor = z.object({ userId: UserId, role: ActorRole });

export const Location = z.object({
  countryCode: CountryCode.nullable(),
  city: z.string().min(1).max(120).nullable(),
});

export const Provenance = z.object({
  kind: z.enum(["intra", "github", "manual", "job_listing", "approved_story", "company_summary"]),
  refId: z.string().min(1).max(200),
  url: HttpUrl.nullable(),
});
```

---

## 3. Entity schemas

Owner column: **A** identity and profile, **B** community, **C** matching, sources and agent, **D** interface. Shared schemas are reviewed by all consumers.

### 3.1 Profile, identity, projects and evidence (Owner A)

```ts
export const Preferences = z.object({
  roleTypes: z.array(RoleType).max(4),
  fieldIds: z.array(FieldId).max(6),
  locations: z.array(Location).max(10),
  remoteAllowed: z.boolean(),
  startPeriod: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).nullable(), // YYYY-MM
  paidOnly: z.boolean(),
  acceptUndisclosedPay: z.boolean(),
});

export const Profile = z.object({
  id: ProfileId,
  userId: UserId,
  displayName: z.string().min(1).max(120).nullable(),
  version: z.number().int().nonnegative(),          // increments on any evidence change
  activePathId: PathId.nullable(),                   // chosen by the student only
  preferences: Preferences,
  createdAt: Timestamp,
  updatedAt: Timestamp,
});

export const Identity = z.object({
  id: IdentityId,
  userId: UserId,
  provider: z.enum(["github", "intra42"]),
  providerUserId: z.string().min(1),                // unique per provider across accounts
  status: z.enum(["unlinked", "linking", "ready", "failed", "disconnected"]),
  scopes: z.array(z.string()).max(20),
  lastSyncedAt: Timestamp.nullable(),
  // tokens MUST NOT appear in any contract, log or client payload (ARCH-12)
});

export const Project = z.object({
  id: ProjectId,
  ownerId: UserId,
  title: z.string().min(1).max(160),
  source: z.enum(["intra42", "github", "manual"]),
  sourceProjectId: z.string().min(1).max(120).nullable(),
  repoUrl: HttpUrl.nullable(),
  description: z.string().max(1000).nullable(),
  importedAt: Timestamp.nullable(),
});

export const Evidence = z.object({
  id: EvidenceId,
  projectId: ProjectId,
  ownerId: UserId,
  skillId: SkillId,
  contributionText: z.string().min(1).max(500),
  evidenceLocation: z.string().min(1).max(300),      // path, file, route or "manual description"
  provenance: Provenance,
  confirmation: z.enum(["unconfirmed", "confirmed", "rejected"]),
  studentReported: z.boolean(),
  updatedAt: Timestamp,
});
```

Rules: only `confirmation === "confirmed"` supports paths and matches (ARCH-34). A manual claim sets `studentReported: true` (ARCH-E4). Removing a skill sets `confirmation: "rejected"` or deletes the claim and increments `profile.version`.

### 3.2 Career path and suggestions (Owner C)

```ts
export const CareerPath = z.object({
  id: PathId,
  name: z.string().min(1).max(80),
  coreSkillIds: z.array(SkillId).min(2),
  taskExamples: z.array(z.string().max(200)).max(10),
  relatedFieldIds: z.array(FieldId).max(5),
});

export const PathSuggestion = z.object({
  pathId: PathId,
  label: z.enum(["strong", "tentative"]),             // "strong" requires >= 2 supported core skills
  reason: z.string().min(1).max(400),
  uncertainty: z.string().min(1).max(300),
  clarifyingQuestion: z.string().max(300).nullable(), // required when label is "tentative"
  supportingEvidenceIds: z.array(EvidenceId).max(20), // confirmed evidence only
  // raw coverage fractions are internal and MUST NOT appear in this contract (ARCH-35)
});
```

### 3.3 Company and summary (Owner B)

```ts
export const Company = z.object({
  id: CompanyId,
  name: z.string().min(1).max(160),
  aliases: z.array(z.string().max(160)).max(20),     // canonical or approved aliases only
  fieldsWithPublishableHistory: z.array(FieldId).max(12),
  createdAt: Timestamp,
  updatedAt: Timestamp,
});

export const AliasReviewState = z.enum(["pending", "approved", "rejected"]);

export const VisibilityCount =
  z.discriminatedUnion("visible", [
    z.object({ visible: z.literal(true), count: z.number().int().min(3) }),
    z.object({ visible: z.literal(false) }),        // renders as "Limited shared history"
  ]);

export const FieldSummary = z.object({
  fieldId: FieldId,
  placements: VisibilityCount,                       // distinct consenting contributors, once per field
  internships: VisibilityCount,                      // optional subdivision; MUST also be suppressed below threshold
});

export const CompanySummary = z.object({
  companyId: CompanyId,
  overall: VisibilityCount,                          // computed independently, never a sum of fields (ARCH-51)
  byField: z.array(FieldSummary).max(12),
  window: z.object({ fromYear: Year, toYear: Year }),
  label: z.literal("self_reported"),
});
```

Rules: a hidden count carries no number and no flag that reveals it is one or two (ARCH-52). Reviewers use a separate internal schema, never this one.

### 3.4 Experience, story and report (Owner B)

```ts
export const Experience = z.object({
  id: ExperienceId,
  ownerId: UserId,                                   // never exposed in public contracts
  companyId: CompanyId,
  fieldId: FieldId,
  roleTitle: z.string().min(1).max(140),
  recordType: z.enum(["worked", "applied_or_interviewed"]),
  engagementType: EngagementType.nullable(),         // required for worked records
  year: Year.nullable(),
  startedWorkConfirmed: z.boolean(),                 // true only after explicit confirmation
  isCurrent: z.boolean().nullable(),
  furthestStage: Stage.nullable(),
  outcome: Outcome,
  aggregateConsent: z.boolean(),                      // default false; counted only if worked + started
  publicationConsent: z.boolean(),                    // default false
  createdAt: Timestamp,
  updatedAt: Timestamp,
  withdrawnAt: Timestamp.nullable(),
});

// Invariants checked in service tests:
// - aggregateConsent is ignored in counts unless recordType === "worked" && startedWorkConfirmed (ARCH-50).
// - one record per real engagement; duplicate submits resolve to the same id (ARCH-45).
// - outcome "started_work" does NOT set startedWorkConfirmed without a separate explicit confirmation.

export const StoryState = z.enum([
  "draft", "submitted", "approved", "edited", "reported", "withdrawn",
]);

export const AssessmentFormat = z.object({
  kind: z.enum(["take_home", "live_coding", "quiz", "pair_programming", "other", "unknown"]),
  durationMinutes: z.number().int().min(1).max(1000).nullable(),
  topics: z.array(z.string().max(120)).max(15),
  followUp: z.string().max(400).nullable(),
});

export const WorkImpressions = z.object({
  responsibilities: z.string().max(600).nullable(),
  technologies: z.array(z.string().max(80)).max(20),
  onboarding: z.string().max(400).nullable(),
  mentorship: z.string().max(400).nullable(),
  advice: z.string().max(400).nullable(),
});

export const StoryDraft = z.object({                 // owner view only
  id: StoryDraftId,
  experienceId: ExperienceId,
  ownerId: UserId,
  state: StoryState,
  roleTitle: z.string().min(1).max(140),
  year: Year.nullable(),
  applicationRoute: z.string().max(300).nullable(),
  stages: z.array(Stage).max(6),
  questionThemes: z.array(z.string().max(120)).max(15),
  assessmentFormat: AssessmentFormat.nullable(),
  workImpressions: WorkImpressions.nullable(),       // only for worked stories
  tips: z.string().max(600).nullable(),
  redactedPreview: z.string().max(6000),             // shown to contributor before submit
  createdAt: Timestamp,
  updatedAt: Timestamp,
});

export const VersionReviewState = z.enum([
  "pending_review", "approved", "rejected", "superseded", "withdrawn",
]);

export const StoryVersion = z.object({
  id: StoryVersionId,
  storyDraftId: StoryDraftId,
  version: z.number().int().min(1),
  redactedText: z.string().max(6000),
  questionThemes: z.array(z.string().max(120)).max(15),
  stages: z.array(Stage).max(6),
  assessmentFormat: AssessmentFormat.nullable(),
  workImpressions: WorkImpressions.nullable(),
  tips: z.string().max(600).nullable(),
  reviewState: VersionReviewState,
  submittedAt: Timestamp,
  reviewedAt: Timestamp.nullable(),
  // reviewerId stays in the private review table, never in reader contracts
});

export const PublicStory = z.object({                // reader and agent view
  storyId: StoryDraftId,
  versionId: StoryVersionId,                         // the currently approved revision
  companyId: CompanyId,
  fieldId: FieldId,
  roleTitle: z.string().min(1).max(140),
  year: Year.nullable(),
  kind: z.enum(["interview_only", "worked"]),
  engagementType: EngagementType.nullable(),
  stages: z.array(Stage).max(6),
  questionThemes: z.array(z.string().max(120)).max(15),
  assessmentFormat: AssessmentFormat.nullable(),
  workImpressions: WorkImpressions.nullable(),
  tips: z.string().max(600).nullable(),
  approvedText: z.string().max(6000),
  approvedAt: Timestamp,
  label: z.literal("self_reported"),
  // MUST NOT contain ownerId, reviewerId, contact details or raw private drafts (CON-05)
});

export const ReportReason = z.enum([
  "personal_details", "confidential_material", "abuse", "inaccurate", "other",
]);

export const Report = z.object({
  id: ReportId,
  storyId: StoryDraftId,
  reporterId: UserId,                                // returned only to reviewers and the reporter
  reason: ReportReason,
  note: z.string().max(600).nullable(),
  status: z.enum(["open", "resolved_hidden", "resolved_dismissed"]),
  createdAt: Timestamp,
  resolvedAt: Timestamp.nullable(),
});
```

### 3.5 Source policy and job (Owner C)

```ts
export const SourceCapabilities = z.object({
  retrieve: z.boolean(),
  display: z.boolean(),
  store: z.boolean(),
  rank: z.boolean(),
  sendToModel: z.boolean(),
});

export const SourcePolicy = z.object({
  sourceId: SourceId,
  name: z.string().min(1).max(120),
  scope: GeographyPool,
  audience: z.enum(["public", "authenticated_students", "entitled_users"]),
  capabilities: SourceCapabilities,
  permissionReference: z.string().min(1).max(300),
  reviewDate: DateOnly,
  retentionDays: z.number().int().min(1).max(3650).nullable(), // null means until removal
  attributionText: z.string().max(300),
  linkRule: z.enum(["source_application_url_required", "employer_url_allowed"]),
  rateLimitPerMinute: z.number().int().min(1).max(600),
  termsUrl: HttpUrl.nullable(),
  takedownContact: z.string().max(200).nullable(),
  version: z.number().int().min(1),
});

export const Compensation = z.object({
  min: z.number().nonnegative().nullable(),
  max: z.number().nonnegative().nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/).nullable(), // ISO 4217
  period: z.enum(["month", "year", "hour", "unknown"]),
  disclosed: z.boolean(),
});

export const Job = z.object({                        // normalized, policy-checked public record
  id: JobId,
  sourceId: SourceId,
  externalId: z.string().min(1).max(200),
  companyId: CompanyId,
  title: z.string().min(1).max(200),
  roleType: RoleType,
  fieldIds: z.array(FieldId).max(6),
  pool: GeographyPool,
  locations: z.array(Location).max(8),
  remote: z.object({ scope: RemoteScope, restriction: RemoteRestriction }),
  employmentType: z.enum(["internship", "full_time", "part_time", "other", "unknown"]),
  educationWording: z.string().max(400).nullable(),
  compensation: Compensation.nullable(),
  requiredSkillIds: z.array(SkillId).max(25),
  preferredSkillIds: z.array(SkillId).max(25),
  responsibilities: z.array(z.string().max(300)).max(25),
  tasks: z.array(z.string().max(300)).max(25),
  applicationUrl: HttpUrl,                           // destination required by the source
  attribution: z.string().max(300),
  postedAt: Timestamp.nullable(),
  deadline: Timestamp.nullable(),
  lastCheckedAt: Timestamp,
  availability: JobAvailability,
  isDemo: z.boolean(),
});
```

### 3.6 Matching and practice (Owner C)

```ts
export const MatchReasonCode = z.enum([
  "closed", "source_policy", "geography", "audience",
  "role_type", "location", "start_period", "compensation", "eligibility_unknown",
]);

export const MatchExplanation = z.object({
  pathId: PathId,
  scoringStatus: z.enum(["scored", "insufficient_detail"]),
  baseFit: z.number().min(0).max(100).nullable(),    // null when insufficient_detail
  band: z.number().int().min(0).max(20).nullable(),  // floor(baseFit / 5); internal ordering key, shown only as fit
  skillEvidence: z.array(z.object({
    skillId: SkillId,
    required: z.boolean(),
    evidenceIds: z.array(EvidenceId).max(10),
  })).max(30),
  gaps: z.array(z.object({
    skillId: SkillId,
    mandatory: z.boolean(),                          // always shown, even when status is scored
  })).max(25),
  responsibilityEvidence: z.array(z.object({
    responsibility: z.string().max(300),
    projectIds: z.array(ProjectId).max(5),
    evidenceIds: z.array(EvidenceId).max(10),
  })).max(25),
  companySignal: z.enum(["publishable_same_field_history", "limited_shared_history"]),
  companySummary: CompanySummary,                    // suppressed values only
  sources: z.array(Provenance).max(20),
  sourceLastCheckedAt: Timestamp.nullable(),
});

export const Match = z.object({
  jobId: JobId,
  eligibility: z.enum(["eligible", "needs_confirmation", "excluded"]),
  exclusionReasons: z.array(MatchReasonCode).max(8),
  explanation: MatchExplanation.nullable(),          // null when excluded
});

export const PracticeSuggestion = z.object({
  jobId: JobId,
  action: z.string().min(1).max(400),
  basis: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("approved_story"), storyId: StoryDraftId, versionId: StoryVersionId }),
    z.object({ kind: z.literal("job_listing"), jobId: JobId, requirementQuote: z.string().max(300) }),
  ]),
  fromStory: z.boolean(),                            // false means the card must say advice cites the listing alone
});
```

### 3.7 Conversation and UI artifacts (Owner D, consumes all)

```ts
export const SelectedContext = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({ kind: z.literal("job"), id: JobId }),
  z.object({ kind: z.literal("company"), id: CompanyId }),
  z.object({ kind: z.literal("path"), id: PathId }),
  z.object({ kind: z.literal("story"), id: StoryDraftId }),
]);

export const MessagePart = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().max(4000) }),
  z.object({ type: z.literal("tool_call"), toolCallId: z.string().max(80), tool: z.string().max(60), args: z.unknown() }),
  z.object({ type: z.literal("tool_result_ref"), toolCallId: z.string().max(80), resultIds: z.array(z.string()).max(50), artifactId: z.string().max(80).nullable() }),
  z.object({ type: z.literal("confirmation"), action: z.string().max(80), summary: z.string().max(400) }),
  z.object({ type: z.literal("error"), code: z.string().max(60), retryable: z.boolean() }),
]);

export const Message = z.object({
  id: MessageId,
  conversationId: ConversationId,
  ownerId: UserId,                                   // never sent to another account
  role: z.enum(["user", "assistant", "tool"]),
  parts: z.array(MessagePart).max(50),
  createdAt: Timestamp,
});

export const ArtifactKind = z.enum([
  "profile", "paths", "shortlist", "role_detail", "company", "story_list", "practice_card",
]);

export const Artifact = z.object({
  id: z.string().max(80),
  kind: ArtifactKind,
  data: z.unknown(),                                 // validated by the artifact schema for its kind
  provenance: z.array(Provenance).max(20),
  notices: z.array(z.enum([
    "limited_shared_history", "insufficient_detail", "needs_confirmation",
    "no_comparable_story", "demo_data", "policy_restricted",
  ])).max(10),
});
```

Artifact payload schemas: `profile` → `{ evidence: Evidence[], projects: Project[] }`; `paths` → `{ suggestions: PathSuggestion[], activePathId: PathId.nullable() }`; `shortlist` → `{ matches: Match[], jobs: Job[], excludedCount: number }`; `role_detail` → `{ job: Job, match: Match }`; `company` → `{ company: Company, summary: CompanySummary, openings: Job[] }`; `story_list` → `{ stories: PublicStory[] }`; `practice_card` → `PracticeSuggestion & { story: PublicStory | null }`.

---

## 4. Service contracts

All service functions accept an authenticated `Actor` first and an input object validated by its schema. They return plain data or a typed `ServiceError`. None returns tokens.

### 4.1 Profile and identity (Owner A)

| Function | Input | Output | Notes |
|---|---|---|---|
| `profile.get` | — | `Profile` | Owner only |
| `profile.evidence` | `{ profileVersion?: number }` | `{ confirmed: Evidence[], unresolved: Evidence[], projects: Project[] }` | Feeds `getProfileEvidence` tool |
| `profile.addManualEvidence` | `{ projectId?, skillId, contributionText, evidenceLocation }` | `{ evidence: Evidence, profileVersion: number }` | Sets `studentReported: true`, `confirmation: "unconfirmed"` |
| `profile.setEvidenceConfirmation` | `{ evidenceId, confirmation: "confirmed" \| "rejected" }` | `{ evidence: Evidence, profileVersion: number }` | Emits `profile.evidence_changed` |
| `profile.removeEvidence` | `{ evidenceId }` | `{ profileVersion: number }` | Deletes claim; recompute downstream |
| `profile.setActivePath` | `{ pathId: PathId }` | `{ activePathId: PathId, profileVersion: number }` | Student choice only; never set by agent |
| `profile.setPreferences` | `Preferences` | `{ preferences: Preferences }` | Recomputes shortlist |
| `identity.beginLink` | `{ provider: "github" \| "intra42" }` | `{ authorizationUrl: HttpUrl }` | PKCE and state created server-side |
| `identity.completeLink` | callback params | `{ identity: Identity }` | Conflict returns `identity_already_linked`; never merges (ARCH-09) |
| `identity.disconnect` | `{ provider }` | `{ identity: Identity, flaggedEvidenceIds: EvidenceId[] }` | Flags dependent claims (ARCH-13) |

### 4.2 Community, companies and stories (Owner B)

| Function | Input | Output | Notes |
|---|---|---|---|
| `experience.save` | `ExperienceInput` | `{ experience: Experience, company: Company }` | Deduplicates by owner+engagement; canonical company confirmation; consent defaults false |
| `experience.setConsent` | `{ experienceId, aggregateConsent?, publicationConsent? }` | `{ experience: Experience }` | Emits `experience.consent_changed`; recomputes summary |
| `experience.delete` | `{ experienceId }` | `{ deleted: true }` | Removes both consents and private data |
| `experience.listMine` | `{ cursor?: string }` | `CursorPage<Experience>` | Owner only |
| `company.getPage` | `{ companyId }` | `{ company: Company, summary: CompanySummary, openings: Job[] }` | Policy-filtered openings; visible summary only |
| `company.listAliases` | `{ companyId }` | `{ aliases: { alias: string, state: AliasReviewState }[] }` | Reviewer or student confirmation helper only |
| `story.getMine` | `{ storyDraftId }` | `StoryDraft & { versions: StoryVersion[] }` | Owner only |
| `story.saveDraft` | `StoryInput` | `{ draft: StoryDraft }` | Saves private draft and redacted preview |
| `story.submit` | `{ storyDraftId }` | `{ draft: StoryDraft, version: StoryVersion }` | Requires contributor preview; state → submitted |
| `story.edit` | `{ storyDraftId, ...StoryInput }` | `{ draft: StoryDraft, version: StoryVersion }` | New version pending review; previous approval stays readable (ARCH-59) |
| `story.withdraw` | `{ storyDraftId }` | `{ draft: StoryDraft }` | Immediate removal from reads and practice cards |
| `story.report` | `{ storyDraftId, reason, note? }` | `{ report: Report }` | Hides story pending review |
| `story.getPublic` | `{ storyDraftId }` | `PublicStory \| null` | Rechecks visibility and resolves approved revision at read time |
| `story.listPublic` | `{ companyId, fieldId?, roleTitle?, cursor? }` | `CursorPage<PublicStory>` | Approved only |
| `review.queue` | `{ cursor? }` | `CursorPage<StoryVersion>` | Reviewer role only |
| `review.decide` | `{ versionId, decision: "approved" \| "rejected", note? }` | `{ version: StoryVersion }` | Reviewer role only; exact text approved |
| `review.resolveReport` | `{ reportId, resolution: "hidden" \| "dismissed" }` | `{ report: Report }` | Reviewer role only |
| `summary.recompute` | `{ companyId, fieldId? }` | `CompanySummary` | Internal; event-driven; output always suppressed |

`ExperienceInput` fields: `companyId` or `newCompanyName`, `fieldId`, `roleTitle`, `recordType`, `engagementType?`, `year?`, `furthestStage?`, `outcome?`, `startedWorkConfirmed?`, `isCurrent?`, `aggregateConsent?`, `publicationConsent?`. The service normalizes the company, rejects fields that do not match the record type, and returns `needs_company_review` for ambiguous names.

### 4.3 Sources, jobs, matching and paths (Owner C)

| Function | Input | Output | Notes |
|---|---|---|---|
| `policy.check` | `{ sourceId, action: "retrieve" \| "display" \| "store" \| "rank" \| "sendToModel", actor }` | `{ allow: boolean, reason: "ok" \| "policy_missing" \| "capability_denied" \| "audience_denied" \| "entitlement_denied" }` | Deny by default; no caller may skip it |
| `sources.fetch` | `{ sourceId }` | `{ fetched: number, upserted: number, rejected: number, lastCheckedAt: Timestamp }` | Worker role only; follows connector lifecycle (SRC rules) |
| `jobs.list` | `{ pool?, companyId?, activeOnly: true, cursor? }` | `CursorPage<Job>` | Policy-filtered per actor |
| `paths.list` | — | `CareerPath[]` | Static editable catalogue |
| `paths.suggest` | `{}` | `{ suggestions: PathSuggestion[], activePathId: PathId \| null }` | Confirmed evidence only |
| `matching.findOpenings` | `{ pathId?, scope?: "all" \| "network_42" \| "morocco_external", fitOnly?: boolean, query?: string }` | `{ matches: Match[], jobs: Job[], excludedCount: number, excludedReasons: Record<MatchReasonCode, number> }` | Same result for screen and tool (ARCH-16) |
| `matching.explain` | `{ jobId }` | `{ job: Job, match: Match }` | `excluded` returns no explanation |
| `matching.suggestPractice` | `{ jobId }` | `PracticeSuggestion & { story: PublicStory \| null }` | Falls back to listing-only basis |

### 4.4 Shared list and error envelopes

```ts
export const CursorPage = <T extends z.ZodTypeAny>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().max(200).nullable() });

export const ServiceErrorCode = z.enum([
  "unauthenticated", "forbidden", "not_found", "invalid_input",
  "conflict", "identity_already_linked", "needs_company_review",
  "policy_denied", "rate_limited", "source_unavailable", "model_unavailable",
]);

export const Problem = z.object({                   // RFC 9457 shape for HTTP boundaries (ARCH-71)
  type: HttpUrl, title: z.string().max(120), status: z.number().int().min(400).max(599),
  detail: z.string().max(400).nullable(), instance: z.string().max(200).nullable(),
  code: ServiceErrorCode,
});
```

Error messages MUST NOT reveal whether another account's private record exists (ARCH-69).

---

## 5. Agent tool contracts (Owner C, constants reviewed by A and B)

Tools are read-only. Each accepts only the input fields listed and MUST NOT accept `userId`, `role` or any raw filter. The actor comes from the session (ARCH-18, ARCH-20).

| Tool | Input schema | Output schema | Artifact | Forbidden |
|---|---|---|---|---|
| `getProfileEvidence` | `{}` | `{ confirmed: Evidence[], unresolved: Evidence[] }` | `profile` | Owner check omitted; evidence from another user |
| `suggestPaths` | `{}` | `{ suggestions: PathSuggestion[], activePathId: PathId \| null }` | `paths` | Unconfirmed evidence; raw coverage fractions |
| `careerRoles` | `{ role?: string }` (2 to 300 characters) | `{ chosenPath: string \| null, note: string, roles: ModelRole[] }`: title, description, score, skills shown with their projects, next skills with the score they bring; for one role also its core skills and close roles | `role_list` | Unconfirmed evidence; another student's scores |
| `findOpenings` | `{ scope?: "all" \| "network_42" \| "morocco_external", fitOnly?: boolean, query?: string }` | `{ matches: Match[], jobs: Job[], excludedCount: number }` | `shortlist` | Changing weights; returning excluded jobs as current; unscoped policy results |
| `explainMatch` | `{ jobId: JobId }` | `{ job: Job, match: Match }` | `role_detail` | Recomputing the score; exposing suppressed counts |
| `getCompany` | `{ companyId: CompanyId }` | `{ company: Company, summary: CompanySummary, openings: Job[] }` | `company` | Returning raw contributor data; unscoped openings |
| `getExperiences` | `{ companyId: CompanyId, fieldId?: FieldId, roleTitle?: string }` | `{ stories: PublicStory[] }` | `story_list` | Drafts, submitted or reported stories, owner or reviewer IDs |
| `searchStories` | `{ question: string }` (3 to 300 characters) | `{ byMeaning: boolean, stories: PublicStory[] }` with company name and fictional label | `story_list` | Drafts, submitted, reported or withdrawn stories, vectors, owner or reviewer IDs |
| `suggestPractice` | `{ jobId: JobId }` | `PracticeSuggestion & { story: PublicStory \| null }` | `practice_card` | Advice from an unapproved or withdrawn story; copying story text into the message |

Validated tool result envelope:

```ts
export const ToolName = z.enum([
  "getProfileEvidence", "suggestPaths", "careerRoles", "findOpenings", "explainMatch",
  "getCompany", "getExperiences", "searchStories", "suggestPractice",
]);

export const ToolOk = <T extends z.ZodTypeAny>(data: T) => z.object({
  ok: z.literal(true),
  tool: ToolName,
  data,
  provenance: z.array(Provenance).max(20),
  notices: z.array(z.string().max(60)).max(10),
  state: z.enum(["complete", "partial", "needs_confirmation", "empty"]),
});

export const ToolError = z.object({
  ok: z.literal(false),
  tool: ToolName,
  error: z.object({
    code: z.enum(["invalid_input", "forbidden", "not_found", "policy_denied", "unavailable", "timeout"]),
    message: z.string().max(300),                    // safe, non-revealing
    retryable: z.boolean(),
  }),
});
```

Chat turn boundary (Owner C defines the handler, Owner D consumes events):

- Request: `POST /api/chat` with `{ conversationId?: ConversationId, selectedContext: SelectedContext, message: string }` (max 4000 chars), validated by schema.
- Response: server-sent events with `data:` payloads of `ChatEvent`: `text_delta`, `tool_call`, `tool_result` (`{ toolCallId, artifact: Artifact }`), `confirmation_request` (`{ action, summary, payload }`), `error` (`{ code, retryable }`), `done` (`{ messageId, conversationId }`).
- The handler MUST apply the step limit, timeout, tool allowlist and untrusted-content wrapping itself. They MUST NOT depend on model compliance alone (ARCH-23 to ARCH-28).
- Model access MUST use the server-side OpenAI-compatible inference endpoint configured by environment variables (base URL, model name, API key). Changing the inference website or model MUST change configuration only, not tool schemas, prompts or event shapes (ARCH-05, ARCH-33).

---

## 6. Confirmed action contracts (Owner of the affected domain)

Mutations are explicit authenticated actions. The UI collects confirmation; the agent can only propose one through `confirmation_request`.

Common request: `{ requestId: string (idempotency key, max 80), input: <action schema> }`.
Common response: `{ ok: true, data, invalidated: string[] }` or `Problem`.

| Action | Owner | Input | Invalidates | Visible effect |
|---|---|---|---|---|
| `identity.beginLink` / callback / `identity.disconnect` | A | provider | profile views, dependent claims | Connection status; flagged claims |
| `profile.setEvidenceConfirmation` | A | `{ evidenceId, confirmation }` | paths, shortlist, explanations | Recomputed paths and matches |
| `profile.removeEvidence` | A | `{ evidenceId }` | paths, shortlist, explanations | Claim removed |
| `profile.addManualEvidence` | A | manual evidence fields | profile views | New unconfirmed claim |
| `profile.setActivePath` | A | `{ pathId }` | shortlist, explanations | New path and shortlist |
| `profile.setPreferences` | A | `Preferences` | shortlist, explanations | Filtered shortlist |
| `experience.save` | B | `ExperienceInput` | company page, summary, shortlist ties | Private record; optional aggregate |
| `experience.setConsent` | B | consent flags | summary, ties, company page | Separate consent choices |
| `experience.delete` | B | `{ experienceId }` | summary, ties, story, practice cards | Record and both consents removed |
| `story.saveDraft` | B | Story fields | owner story view | Private draft |
| `story.submit` | B | `{ storyDraftId }` | reviewer queue | Submitted for review |
| `story.edit` | B | Story fields | reviewer queue | New version pending; old stays readable |
| `story.withdraw` | B | `{ storyDraftId }` | company page, practice cards, saved references | Immediate removal |
| `story.report` | B | `{ storyDraftId, reason, note? }` | story visibility | Hidden pending review |
| `review.approve` / `review.reject` | B | `{ versionId, note? }` | company page, practice cards | Approved revision becomes visible |
| `review.resolveReport` | B | `{ reportId, resolution }` | story visibility | Hidden or restored |
| `sources.fetch` (worker only) | C | `{ sourceId }` | jobs, matches, company openings | New or updated listings |

Every action MUST be authorized against the session actor and MUST be safe to retry with the same `requestId` (ARCH-74).

---

## 7. Domain events (normative)

Events use an outbox table `outbox_events(id, type, payload, created_at, processed_at)`. The payload is stored as JSON, validated by the schema below. Consumers MUST be idempotent.

| Event | Emitted by | Payload | Consumers |
|---|---|---|---|
| `profile.evidence_changed` | A | `{ userId, profileVersion, evidenceIds }` | Path suggestions, shortlist cache |
| `profile.path_or_preferences_changed` | A | `{ userId, profileVersion, activePathId, preferences }` | Shortlist, explanations |
| `company.alias_approved` | B | `{ companyId, alias }` | Company summary recompute |
| `experience.consent_changed` | B | `{ experienceId, companyId, fieldId, aggregateConsent }` | Company summary, ranking ties |
| `experience.deleted` | B | `{ experienceId, companyId, fieldId, storyDraftId }` | Summary, story reads, practice cards |
| `story.submitted` | B | `{ storyDraftId, versionId }` | Reviewer queue |
| `story.approved` | B | `{ storyDraftId, versionId, companyId, fieldId }` | Company page, practice cards |
| `story.reported` | B | `{ storyDraftId }` | Story reads, company page, practice cards |
| `story.withdrawn` | B | `{ storyDraftId }` | Story reads, company page, practice cards, saved references |
| `source.policy_changed` | C | `{ sourceId, version }` | Jobs, shared catalogue cache |
| `job.upserted` / `job.expired` / `job.retention_purged` | C | `{ jobId, sourceId, companyId }` | Shortlist, company openings |

Event schema: `{ id: string, type: EventType, payload: object, createdAt: Timestamp }`. An event payload MUST NOT contain private draft text, tokens or raw contributor identifiers beyond the owner-scoped ID needed by the consumer.

---

## 8. UI and component contracts (Owner D, data from all owners)

Components receive a typed artifact or view model. They MUST NOT fetch, score or filter on their own (CON-06).

| Component | Artifact kind | Props | Events emitted |
|---|---|---|---|
| Evidence panel | `profile` | `{ evidence, projects }` | `confirmEvidence`, `removeEvidence`, `addManualEvidence` |
| Career cards | `paths` | `{ suggestions, activePathId }` | `choosePath`, `explorePath` |
| Search controls | — | `Preferences` | `updatePreferences` |
| Shortlist | `shortlist` | `{ matches, jobs, excludedCount }` | `openJob`, `openCompany`, `toggleFitOnly`, `setScope` |
| Role detail | `role_detail` | `{ job, match }` | `openOriginalOffer`, `shareExperience`, `askPractice` |
| Company view | `company` | `{ company, summary, openings }` | `openJob`, `openStory`, `shareExperience` |
| Story list / reader | `story_list` | `{ stories }` | `openStory`, `reportStory` |
| Story editor | — | `{ draft }` | `saveDraft`, `preview`, `submitStory`, `editStory`, `withdrawStory` |
| Practice card | `practice_card` | `PracticeSuggestion & { story }` | `openSource` |
| Agent panel | — | `{ conversationId, selectedContext?, stream }` | `sendMessage`, `confirmAction`, `cancelAction` |

Workspace state (Zustand store, shape is normative):

```ts
interface WorkspaceState {
  panel: "opportunities" | "career_paths" | "companies" | "profile" | "experiences";
  selected: SelectedContext;
  shortlist: { orderedJobIds: JobId[]; version: string; fitOnly: boolean; scope: "all" | "network_42" | "morocco_external" };
  chatOpen: boolean;
  drafts: Record<string, { dirty: boolean; updatedAt: number }>; // keyed by record ID
}
```

Rules: a chat follow-up resolves IDs against `shortlist.orderedJobIds` of the displayed version (ARCH-30). A background refresh MUST NOT clear `drafts[recordId].dirty` (ARCH-67). The selected record stays visible when switching between workspace and chat on narrow screens.

---

## 9. Fixtures and parallel work (normative)

Each owner MUST publish fixtures under `fixtures/contracts/<owner>/` that parse against these schemas, and a contract test MUST import them. Fixtures are isolated from demo and live data.

| Owner | Fixtures provided | Needed by | Available |
|---|---|---|---|
| A | `Profile`, `Identity`, `Project`, `Evidence` (confirmed, unresolved, rejected, manual) | A, C, D | Checkpoint 0 (hour 3) |
| B | `Company`, `CompanySummary` (visible and suppressed), `Experience`, `StoryDraft`, `StoryVersion`, `PublicStory`, `Report` | B, C, D | Checkpoint 0–1 |
| C | `CareerPath`, `PathSuggestion`, `SourcePolicy`, `Job`, `Match`, `PracticeSuggestion` | B, C, D | Checkpoint 0–1 |
| D | `SelectedContext`, `Message`, `Artifact`, `ChatEvent` examples and the mock streaming route | A, B, C, D | Checkpoint 0 |

Shared demo fixtures MUST include the worked example from the architecture: Atlas Labs (82.9, three qualifying backend contributors), Cedar Tech (84.0, limited shared history) and North Stack (78.0, eight reports), all labeled `isDemo: true` or fictional, plus one employer with no current openings and one expired listing.

Parallel build rules:

| ID | Requirement |
|---|---|
| CON-09 | Each owner MUST build against fixtures, not wait for another owner's implementation. A screen or tool that consumes missing data MUST show its contract-defined empty or unavailable state. |
| CON-10 | A consumer MUST NOT add a field it needs without the owning team updating the schema, this document and the fixture. |
| CON-11 | Shared fixtures MUST pass strict schema parsing in CI. The demo dataset MUST be resettable without touching real records (PROD-12). |
| CON-12 | A fake or mock used for parallel work MUST validate its outputs against the same schemas as the real implementation, so swapping in the real service changes no contract. |

---

## 10. Expected edge cases and best solutions (normative)

| ID | Case | Required solution |
|---|---|---|
| CON-E1 | A caller sends an extra field (for example `userId` or `aggregateConsent` in a read request) | Reject with `invalid_input` under strict schemas. Never trust a body-supplied actor or consent. |
| CON-E2 | An enum must gain a value (for example a new stage) | Add the value, update this document and fixtures, and make consumers handle unknown values as "unknown" before deployment. |
| CON-E3 | Optional data arrives as empty string, zero or `"N/A"` | Services normalize to `null`. Components render the unknown state; zero stays zero only when real. |
| CON-E4 | A client renders a saved story reference after withdrawal | `story.getPublic` returns `null`; the component shows "unavailable" and the practice card is cleared (ARCH-62). |
| CON-E5 | Two services emit the same event twice (retry) | Consumers are idempotent by event ID; counts do not double (ARCH-45). |
| CON-E6 | Timestamps arrive with offsets or without a zone | Reject or normalize to UTC RFC 3339 at the boundary; store UTC only. |
| CON-E7 | A malformed or tracking-laden URL arrives | Validate scheme and shape; strip tracking parameters for dedupe; keep the source's required application URL in `applicationUrl`. |
| CON-E8 | A summary arrives with a hidden count and an inference flag | Schema has no field for it; reject unknown fields. UI shows "Limited shared history" only. |
| CON-E9 | A list cursor points to a record removed or now hidden | Return the next valid page without the removed item; never error with private detail. |
| CON-E10 | Tool output fails validation after a model-adjacent change | Return `ToolError` with `unavailable` and retryable false, keep the last valid artifact, log the schema path without private content. |
| CON-E11 | Duplicate action request with the same `requestId` | Return the first stored result; do not apply the mutation twice. |
| CON-E12 | Fixture or demo record slips into real summaries or ranking | `isDemo` filters and separate fixtures prevent counting; a test asserts demo records never appear in live queries. |

---

## 11. References

| Reference | Use |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords |
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) | Timestamp and full-date formats |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | URL syntax |
| [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) | Problem details shape |
| [ISO 3166-1 alpha-2](https://www.iso.org/iso-3166-country-codes.html) | Country codes |
| [ISO 4217](https://www.iso.org/iso-4217-currency-codes.html) | Currency codes |
| [Crockford Base32 / ULID](https://github.com/ulid/spec) | ID alphabet and sortable format |
| [Zod](https://zod.dev) | Schema validation |
| [Vercel AI SDK](https://ai-sdk.dev/docs/introduction) | Tool calling and streaming event model |
| [AI SDK OpenAI-compatible providers](https://ai-sdk.dev/providers/openai-compatible-providers) | OpenAI-style inference endpoints |

Project documents: [Product overview](../README.md) · [Architecture](architecture.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md) · [Build plan](implementation-plan.md)
