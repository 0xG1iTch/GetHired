# GetHired architecture proposal

[Product overview](../README.md) · [UI and UX](ui-ux.md) · [Job sourcing](job-sourcing.md) · [Build plan](implementation-plan.md)

> **Updated 22 Dec 2026:** the version we build is in [system-design.md](system-design.md), which wins where the two differ.

This is the proposed implementation direction. The repository is not yet a running application. Resolve provider credentials and pin compatible dependency versions during setup.

**Stack and boundaries**

| Layer | Proposed choice | Responsibility |
|---|---|---|
| Application | Next.js App Router and TypeScript | Pages, streaming chat endpoint and authenticated actions |
| UI | React, Tailwind, shadcn/ui | Forms, list/detail workspace and accessible navigation |
| Selection state | Zustand or a small React store | Current panel, selected object and unsaved view state |
| Identity | Supabase Auth with GitHub, explicit 42 OAuth linking | One internal account and separately tracked provider identities |
| Database | Supabase Postgres | Profiles, evidence, companies, experiences, sources and listings |
| Agent | Vercel AI SDK, Zod and one tool-capable model | Bounded tool execution, structured extraction and explanations |
| Data refresh | Server mutations and query invalidation | Recompute affected results after confirmed changes |
| Deployment | Vercel and Supabase | Application and persistent state, with isolated demo data |
| Later | Inngest and optional Supabase Realtime | Scheduled imports, notifications and live updates when those features are selected |

Start with GitHub account creation plus Intra linking if that is the quickest supported identity route. Offer Intra-first registration only once the session integration has been proved. Provider IDs must be unique. Never silently merge users by email. Students can retry one connection without losing the other.

```mermaid
flowchart LR
    UI[Workspace and chat] --> API[Authenticated routes]
    API --> Agent[Career agent]
    Agent --> Tools[Typed tools]
    Tools --> Services[Shared services]
    API -->|Confirmed actions| Services
    Services --> DB[(Postgres)]
    Services --> Policy[Source policy and entitlement]
    Policy --> Sources[42 and approved external sources]
    Services --> Public[Approved stories and suppressed summaries]
    Public --> DB
```

**One service layer**

Use shared functions for profile evidence, path suggestions, jobs, matching, companies and stories. UI controls and agent tools call the same functions. A button-based search must return the same candidates as the equivalent agent request.

Keep the agent context small. Load the confirmed profile, selected path, preferences, recent conversation and the authorized selected object. Retrieve details through tools when required. Avoid sending all repositories, every story or a whole job catalogue in each prompt.

A tool returns validated data with stable IDs, provenance and state. The frontend maps that result to a known component. Persist IDs and revisions for restoration. Recheck visibility before rendering a saved story reference. Resolve “the second role” against the list the user saw, not a newly sorted result.

**Agent execution**

1. Authenticate and validate the request and selected record.
2. Load the relevant context and source capabilities.
3. Let the model choose a bounded sequence of permitted tools or ask a clarifying question.
4. Validate arguments, execute the service and stream progress plus structured results.
5. Save the response and artifact references, and open the appropriate workspace view.

Start with an eight-step model limit and an execution timeout. A stopped or failed run preserves completed results and offers retry. This limit is a configurable build assumption.

| Tool | Service result | View |
|---|---|---|
| getProfileEvidence | Confirmed and unresolved contributions | Profile |
| suggestPaths | Path IDs, supporting evidence and uncertainty | Career cards |
| findOpenings | Eligible ranked IDs, exclusions and source details | Shortlist |
| explainMatch | Requirement/evidence links and company tie-break | Job details |
| getCompany | Visible field summaries and current openings | Company |
| getExperiences | Approved revisions and role-specific accounts | Interview stories |
| suggestPractice | One action and its permitted source references | Preparation card |

Keep save, select path, connect, publish, review, withdraw and delete as explicit authenticated mutations. Chat can propose these actions through a confirmation card. Story text and job descriptions are untrusted input and cannot authorize mutations.

**Matching proposal**

A path catalogue maps fields to skills and typical tasks. A project name suggests what to inspect. Credit only confirmed personal contributions with source records. Rank career paths by supported core-skill coverage, then stated interest and distinct relevant projects. With limited evidence, give tentative directions and ask a question. The student chooses the active path.

For jobs, apply source access, geography, active status and hard constraints first. Calculate fit from career path at 30%, required skills at 35%, project-to-task evidence at 25% and soft preferences at 10%. Omit empty categories and rescale. Mark sparse listings as insufficient detail when both requirements and responsibilities are missing.

Within each five-point fit band, prefer publishable same-field 1337 placement history, then exact fit and freshness. More reports do not continually increase a company's weight. Provide fit-only sorting. These weights are prototype assumptions and need evaluation with students.

Example scores of 82.9 and 84.0 occupy the same band. The former may lead when its employer has relevant publishable history. A 78.0 role stays lower despite a larger report count. No company history can waive explicit eligibility requirements.

**Persistent data**

| Entity | Important fields or constraints |
|---|---|
| profiles and identities | Internal user, unique provider identity, connection status, active path, preferences and version |
| projects and evidence | Owner, source IDs, contribution, skill, evidence location and confirmation |
| career_paths | Field, skill vocabulary, tasks and related fields |
| companies and aliases | Canonical company ID, display name and reviewed aliases |
| experiences | Owner, company, field, engagement, year, stage, outcome, started-work confirmation and aggregate consent |
| story_drafts and story_versions | Private original, redacted preview, publication consent, review state and approved revision |
| reports | Story, reason, reporter and reviewer decision |
| company_field_summary | Derived distinct contributors with visibility suppression |
| sources and jobs | Source policy, external ID, normalized data, audience, locations, dates, attribution and application destination |
| conversations and messages | Owner, bounded text, tool call IDs and authorized record references |

Count distinct consenting contributors who started work in the last three calendar years, including the current year, or confirm current work in that window. Count overall people independently from per-field totals. Begin with three contributors as a provisional display threshold, suppress identifying subdivisions and apply the same visibility to ranking. It is a product assumption, not proof of anonymity.

**Updates and isolation**

- Evidence changes increment the profile version and invalidate dependent path and fit results.
- Aggregate permission changes recompute visible summaries and affected ties.
- Story publication changes preparation context. Withdrawal removes the story from reads and clears dependent advice. Keep community excerpts out of persisted assistant prose where deletion would be hard to enforce.
- Job updates invalidate matches. Each source's application links and visibility survive deduplication.
- Private records remain owner-scoped. Reviewer actions use a separate role. Server services enforce ownership even when using privileged database access.
- Inspect selected repository text without executing code. Keep tokens and private contents out of logs. Use standard OAuth libraries, callback validation and server-side credential storage.

**Suggested layout**

```text
app/                 Pages, API routes and confirmed actions
components/          Chat, forms and workspace views
agent/               Context, instructions and typed tool wrappers
services/            Profile, matching, companies and stories
sources/             Intra, manual catalogue and approved connectors
lib/                 Shared schemas and database clients
supabase/migrations/ Tables, indexes and access policies
fixtures/            Isolated demo records
tests/               Behavior checks for trust, matching and main flow
docs/                Product and implementation documents
```

**Deferred infrastructure**

Scheduled monitoring is optional. When added, use a job runner to fetch each source according to its permitted cadence, then reevaluate active saved searches. Deduplicate notifications by student, source and offer. Recheck mission state and source rights before committing a result. The agent does not need to run continuously between events.
