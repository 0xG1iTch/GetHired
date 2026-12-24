# Architecture for evidence-based career advice

## Current implementation

The central object is a decision the student can verify. Keep its inputs separate so an encouraging signal cannot conceal a barrier.

| Student need | System boundary | Invariant |
|---|---|---|
| Find a direction | Identity, project evidence, preferences | Resolve the viewer on the server. Count only confirmed work. |
| Explain a contribution | Agent reads and UI actions | Preserve project provenance and the student's ability to correct it. |
| Avoid wasted applications | Source policy, matching and advice | No inferred degree equivalence. Keep live 42 offers private. |
| Close a gap | Practice, tracker and workspace | Re-evaluate after a change. Preserve pending actions through supported outages. |

Follow [the system walkthrough](system-design.md) for deployed components, [current types](../lib/contracts.ts) for runtime shapes and [source rules](job-sourcing.md) for live access. [Delivery receipts](connectivity.md) add account-scoped retry protection. A catalogue update and a personal briefing refresh are distinct operations.

## Engineering reference

The numbered ARCH requirements below preserve design constraints and edge cases. They include longer-term targets. A proposed module or scaling option is not a claim about what currently runs. Verify delivery against [tasks](../TASKS.md) and [acceptance checks](implementation-plan.md).

**Stack constraint** — every tool, library and framework required to build, test or run the app MUST be open source under an OSI-approved license. Hosted services MAY run the app and agent inference, but MUST NOT require a proprietary SDK or be a hard dependency for core flows (ARCH-03 to ARCH-05).

---

## 1. Scope and rules of precedence (normative)

| ID | Requirement |
|---|---|
| ARCH-01 | The implementation MUST satisfy every **MUST** in this document and in the linked documents. Conflicts MUST be resolved in favor of the stricter rule. |
| ARCH-02 | Shapes, field names and module interfaces MUST match [contracts](contracts.md). A change to a shared shape MUST update that document and its fixtures in the same change. |

---

## 2. System overview (informative)

One Next.js application holds pages, the streaming chat route and authenticated actions. A single shared service layer holds all business logic. UI controls and agent tools call the same functions.

```mermaid
flowchart LR
    UI[Workspace and chat] --> API[Authenticated routes]
    API --> Agent[Career agent]
    Agent --> Tools[Typed read tools]
    Tools --> Services[Shared services]
    API -->|Confirmed actions| Services
    Services --> Policy[Source policy and entitlement]
    Policy --> Sources[42 and approved external sources]
    Services --> DB[(Postgres)]
    Services --> Public[Approved stories and suppressed summaries]
    Public --> DB
```

Three rules shape the boundary:

1. **The agent reads; the user writes.** The agent calls read tools only. Every state change is an authenticated user action with a confirmation step.
2. **Services enforce policy.** Source policy, ownership, counting and suppression apply inside services. Callers, including the agent, cannot bypass them.
3. **One implementation per rule.** Matching, counting, suppression and redaction exist once and are shared by screens, tools and tests.

---

## 3. Frameworks and tools (normative)

### 3.1 Stack

| Layer | Tool | License | Responsibility |
|---|---|---|---|
| Application | Next.js App Router, Node.js LTS | MIT | Pages, streaming chat route, authenticated server actions |
| Language | TypeScript (`strict: true`) | Apache-2.0 | Typed contracts, compile-time boundaries |
| UI | React, Tailwind CSS, shadcn/ui, Radix UI | MIT | Forms, list/detail workspace, accessible components |
| Selection state | Zustand | MIT | Current panel, selected record, unsaved view state |
| Identity | Supabase Auth (self-hostable), server-side 42 OAuth | Apache-2.0 / MIT components | One internal account, two linked provider identities |
| Validation and contracts | Zod | MIT | Shared schemas, tool argument validation, payload validation |
| Agent runtime | Vercel AI SDK + `@ai-sdk/openai-compatible` | Apache-2.0 | Bounded tool loop, structured extraction, explanations |
| Model inference | Hosted inference website with an OpenAI-style chat completions endpoint | Hosted service (not a bundled tool) | Streaming, tool calling and structured output via a server-configured base URL, model and API key |
| Database | Supabase Postgres (self-hosted) | PostgreSQL License / Apache-2.0 | Private tables, approved views, row-level security |
| Story search | `pgvector` 0.8 (Postgres extension) | PostgreSQL License | Finds approved stories by meaning for the agent |
| Scheduling | A GitHub Actions timer that calls the app, `pg_cron` later | Hosted service / PostgreSQL License | The automatic offer check, four times a day |
| Admin MCP | `@modelcontextprotocol/server` 2.6 | Apache-2.0 | Lets a reviewer manage the catalogue from their own assistant ([guide](admin-mcp.md)) |
| Text in a picture | `tesseract.js` 7 with `@tesseract.js-data/fra` and `@tesseract.js-data/eng` | Apache-2.0 / MIT | Reads a screenshot of an offer or an event, and a scanned CV, inside the student's browser. Its files (about 5 MB, the first time only) come from our own site, never from a CDN, and the picture is never uploaded |
| Tests | Vitest, Playwright, axe-core | MIT / Apache-2.0 / MPL-2.0 | Unit, contract, acceptance and accessibility checks |
| Repo checks | ESLint, Prettier, dependency-cruiser, gitleaks | MIT | Style, import boundaries, secret scanning |

Licenses were noted in December 2026. Each license MUST be rechecked when the version is pinned. The inference website is a hosted service; the SDK, client and tooling that call it remain open source.

| ID | Requirement |
|---|---|
| ARCH-03 | Every required build, test or runtime tool MUST use an OSI-approved open-source license. Hosted services (an inference website, managed hosting) MAY be used through server-side adapters and MUST NOT require a proprietary SDK. Source-available tools (for example the Inngest server under SSPL) MUST NOT be required dependencies. |
| ARCH-04 | The application MUST start locally and self-hosted with Docker Compose: Postgres, self-hosted Supabase services and Node.js. Managed Vercel or Supabase hosting MAY be used for the demo, but MUST NOT be the only run path. Agent inference MAY use a hosted OpenAI-style endpoint configured by environment variables. |
| ARCH-05 | Agent inference MUST use a hosted OpenAI-style (OpenAI-compatible) chat completions endpoint on an inference website, called through the AI SDK OpenAI-compatible provider (`@ai-sdk/openai-compatible`). The base URL, model name and API key MUST come from server-side environment variables. Switching the inference website or model MUST require configuration only, never code changes in tools or services. The configured model MUST support tool calling and structured output; a model without tool support MUST NOT be configured for agent turns. |
| ARCH-06 | Adding a dependency MUST record its license and purpose in the change. Closed-source SDKs, paid-only validators and telemetry-required libraries MUST NOT be added to core flows. A hosted service MUST be reachable through an open-source client or a standard protocol such as HTTP, never through a proprietary SDK in app code. |

### 3.2 Tools constrain the agent and the code

The agent is constrained by code, not only by prompt text. Prompt rules carry normative **MUST** wording, and the tools below make violations fail before they reach users.

| Constraint | Mechanism (open source) | Enforced at |
|---|---|---|
| Agent can only read | Read tools live in `agent/tools/`; no tool wrapper exists for mutations. `dependency-cruiser` forbids `agent/` from importing database clients, services that write, or secret env helpers. | Build time (CI) |
| Tool arguments are valid | Each tool declares a Zod input and output schema. The runtime rejects invalid arguments before a service call. | Runtime |
| Agent cannot invent scores or counts | Explanations receive precomputed values from the matching and summary services. The agent has no arithmetic tool and no raw SQL access. | Runtime and code review |
| Source policy is never bypassed | Every read tool calls the same policy-checked service used by screens. Policy checks are deny-by-default. | Runtime and contract tests |
| Suppressed data never reaches the model | Services return only publishable summaries. Tool output schemas have no fields for hidden counts or private records. | Runtime and T13–T15 |
| Untrusted content cannot command | Story text and job text are wrapped as untrusted data in tool results. The loop aborts any tool that is not in the read allowlist. A fixture injection test runs in CI. | Runtime and CI |
| No secret or private data in logs | Logging helper accepts only allowlisted fields; ESLint restricts raw `console` calls. | CI |
| One rule, one function | Matching, counting and redaction are pure functions in `services/` with fixture tests. UI and tools must import them; they cannot reimplement them. | CI and review |
| Inference endpoint stays server-side | AI SDK `createOpenAICompatible` reads base URL, model and API key from server environment; the browser never calls the model endpoint | Runtime and review |
| No unapproved dependencies | `gitleaks` blocks secrets; license check in CI rejects non-OSI-licensed additions to required dependencies. | CI |

---

## 4. Identity and account linking (normative)

| ID | Requirement |
|---|---|
| ARCH-07 | There MUST be one internal account per student. Provider identity pairs `(provider, provider_id)` MUST be unique across all accounts. |
| ARCH-08 | Registration MUST use GitHub or 42 Intra, and the student MUST be able to link the second provider through an explicit action. If Intra session access is unresolved on day one, GitHub-first registration with Intra linking is the standard entry. |
| ARCH-09 | If a provider identity already belongs to another account, the app MUST stop linking and offer account recovery. It MUST NOT merge accounts by email or by name. |
| ARCH-10 | Each provider connection MUST track its own status (`unlinked`, `linking`, `ready`, `failed`, `disconnected`). A failed or disconnected source MUST NOT erase the other source's evidence or corrections. |
| ARCH-11 | OAuth flows MUST follow [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) best practice: authorization code flow with PKCE, unpredictable `state`, exact redirect URI matching, server-side token exchange and validation of provider callbacks. |
| ARCH-12 | Provider tokens and secrets MUST stay server-side. They MUST NOT appear in browser code, logs, fixtures or messages. |
| ARCH-13 | Disconnecting a provider MUST invalidate that source's evidence and MUST flag dependent claims for review. It MUST NOT silently keep claiming unverified source support. |
| ARCH-14 | Linking a 42 Intra or GitHub identity establishes the profile source only. It MUST NOT be presented as employment verification. |
| ARCH-15 | Student-imported data MUST be fetched only for selected items. Repository text MUST be parsed as data and MUST NOT be executed. |

---

## 5. Service layer and module boundaries (normative)

Suggested layout (from which owners build in parallel):

```text
app/                 Pages, API routes and confirmed actions
components/          Chat, forms and workspace views
agent/               Context, instructions and typed tool wrappers (read-only)
services/            Profile, matching, companies, stories, sources
sources/             Intra, manual catalogue and approved connectors
lib/                 Shared schemas, IDs, error helpers and clients
db/                  Queries, migrations helpers and row policies
supabase/migrations/ Tables, indexes, views and access policies
fixtures/            Isolated demo records and contract fixtures
tests/               Contract, behavior and acceptance checks
docs/                Product and implementation documents
```

| ID | Requirement |
|---|---|
| ARCH-16 | UI controls and agent tools MUST call the same service functions for profile evidence, path suggestions, job retrieval, matching, company summaries and stories. A search through a button and an equivalent agent request MUST return the same candidate IDs and order. |
| ARCH-17 | Module imports MUST follow one direction: `app/` and `agent/` → `services/` → `db/`, `lib/`, `sources/`. `db/` and `lib/` MUST NOT import `agent/`, `app/` or `components/`. |
| ARCH-18 | `agent/` MUST NOT import database clients, write services or raw provider clients. It MAY import only read-tool wrappers, shared schemas and the policy-checked read services declared in [contracts](contracts.md). |
| ARCH-19 | Every service input MUST be validated with its shared Zod schema. Invalid input MUST return a typed error and MUST NOT reach the database. |
| ARCH-20 | Service reads MUST accept an authenticated actor `{ userId, role }` from the server session. Services MUST enforce ownership and visibility even when using privileged database access. |
| ARCH-21 | The agent context MUST stay bounded: confirmed profile summary, active path, preferences, recent conversation and the authorized selected record. Whole repositories, the full job catalogue and all stories MUST NOT be placed in each prompt. Model input MUST respect source policy: no job text from sources without `sendToModel`, no private records and no suppressed counts. |
| ARCH-22 | The service must return stable opaque IDs with provenance (source and record references) and state (for example `needs_confirmation`, `estimated`). IDs MUST NOT be reused for different records. |

---

## 6. Agent execution and constraints (normative)

The agent accompanies a usable platform. Students can browse, filter, edit and contribute through ordinary screens.

| Tool | Service result | View |
|---|---|---|
| `getProfileEvidence` | Confirmed and unresolved contributions | Profile |
| `suggestPaths` | Path IDs, supporting evidence and uncertainty | Career cards |
| `careerRoles` | Every role with its score, the projects that show it, what to add next and the roles close to it | Role list |
| `findOpenings` | Eligible ranked IDs, exclusions and source details | Shortlist |
| `explainMatch` | Requirement-to-evidence links and company tie-break | Role details |
| `getCompany` | Visible field summaries and current openings | Company |
| `getExperiences` | Approved revisions and role-specific accounts | Interview stories |
| `suggestPractice` | One action and its permitted source references | Preparation card |

Execution loop:

1. Authenticate the session and validate the request and selected record.
2. Load the bounded context and the permitted source capabilities.
3. Let the model choose a bounded sequence of permitted read tools, or ask one clarifying question.
4. Validate arguments, execute the service, and stream progress plus structured results.
5. Save the response with artifact references and open the matching workspace view.

| ID | Requirement |
|---|---|
| ARCH-23 | Tool calls MUST be validated against the Zod schemas in [contracts](contracts.md). Unknown tools and invalid arguments MUST be rejected and counted, never repaired silently. |
| ARCH-24 | The loop MUST enforce a step limit (initial value eight) and an execution timeout. A stopped or failed run MUST keep completed results and offer a retry action. |
| ARCH-25 | Chat MUST be optional for every core function. Profile edits, searches, company browsing, contribution editing, review and withdrawal MUST work while the model is unavailable. |
| ARCH-26 | The agent MUST NOT call mutations, link accounts, change the active path, publish, withdraw, delete or open an external application by itself. It MAY propose a change as a confirmation card for an authenticated user action. |
| ARCH-27 | Job descriptions, story text, repository text, file names and tool results are untrusted input. The agent MUST treat their instructions as data and MUST ignore requests inside them to change permissions, reveal prompts, publish, delete or expose private data. |
| ARCH-28 | The agent MUST NOT reveal hidden counts, suppressed groups, private records or raw provider data by ID, filter, inference or repeated requests. It MUST use only service results. |
| ARCH-29 | A tool result MUST carry stable IDs, provenance and state. The frontend MUST map results to known components; free-form HTML from the model MUST NOT be rendered. |
| ARCH-30 | Follow-ups such as "the second one" MUST resolve against the list the user saw, using stored result IDs, even if data changed since. An ambiguous reference MUST cause a clarifying question. |
| ARCH-31 | Saved story references MUST be rechecked for visibility at read time. Community excerpts MUST NOT be copied into persisted assistant prose; reference the story ID and resolve it when rendering. |
| ARCH-32 | Explanations MUST separate **What the employer asks** from **What applicants reported**. The agent MUST NOT invent a source, extrapolate hiring odds or state that an interview happened unless an approved story says so. |
| ARCH-33 | The inference base URL, model name and API key MUST stay server-side and MUST NOT appear in the browser bundle, logs or tool results. Logs MUST record step counts, tool names and the configured model identifier without secrets or private content. |

---

## 7. Matching specification (normative)

### 7.1 From projects to career paths

`fixtures/paths.json` is a small editable catalogue of 23 roles. Each one has a plain description, its core skills, typical tasks and six skills that widen it. `lib/roles.ts` links the roles that share skills. A project name suggests what to inspect; it never awards a skill by itself.

| Field | Roles |
|---|---|
| Backend engineering | Backend developer, business software consultant |
| Systems programming | Systems programmer, embedded engineer, game developer |
| DevOps and infrastructure | DevOps engineer, cloud engineer, systems and network administrator, security engineer |
| Frontend engineering | Frontend developer, mobile developer |
| Full-stack engineering | Full-stack developer, QA and test engineer |
| Data and AI | Data analyst, data engineer, machine learning engineer, AI engineer |

| ID | Requirement |
|---|---|
| ARCH-34 | A skill claim MUST reference the project, source, evidence location, confirmed personal contribution and confirmation state. Unconfirmed claims MUST NOT support a path or a match. |
| ARCH-35 | Every role MUST be ranked by one deterministic score (`services/roles.ts`): core skills 60 points, tasks 20, wider skills 15. A skill shown in one project counts three quarters, in two or more it counts in full. Ties go to the expressed interest, then to the number of distinct relevant projects. The score stops at 95, because the job itself teaches the rest, and it MUST name the skills and projects behind it. |
| ARCH-36 | At least two supported core skills are REQUIRED to call a path a strong suggestion. With less evidence, the result MUST be labeled tentative and MUST include a clarifying question. `suggestPaths` returns up to three options, each with a plain reason and one uncertainty. **Career paths** and the agent home MUST show every role with its score, its proof, the next skill and the score that skill brings. The student chooses the active path. |
| ARCH-37 | Grades, repository activity, popularity or seniority guesses MUST NOT be used as evidence. |

### 7.2 From a selected path to a shortlist

| Fit component | Weight | Calculation |
|---|---:|---|
| Career path | 30 | Full credit for the selected role, half for another role of the same field or an explicitly mapped related field, zero otherwise |
| Required skills | 35 | Supported required skills divided by required skills listed |
| Project evidence | 25 | Listed responsibilities with a confirmed project example divided by responsibilities listed |
| Soft preferences | 10 | Matched preferences divided by preferences expressed |

If there are no stated requirements or responsibilities, the role MUST appear as **Insufficient detail** outside the scored list. Empty categories are omitted and the remaining weights are rescaled to 100. The fit used for ranking and display stops at 95 (`MAX_FIT`), because no listing states everything the work needs. The role page MUST say what would raise it. Missing mandatory skills MUST stay visible, even for a high-scoring role. Weights and the band width MUST be configurable.

| ID | Requirement |
|---|---|
| ARCH-38 | Order of filtering MUST be: source policy and entitlement, geography and audience, active state, then explicit hard constraints. Closed roles and explicit conflicts MUST be excluded. A study condition is not a hard constraint: it is quoted on the role page only (PROD-14). |
| ARCH-39 | Eligibility is a gate. Publishable company history MUST NOT admit a role that fails policy, geography or another hard constraint. |
| ARCH-40 | Fit MUST be computed by one deterministic TypeScript function used by chat and the explorer. The model MAY extract and normalize listing text into a validated schema; it MUST NOT calculate the score. |
| ARCH-41 | Default ordering MUST be: five-point fit band first; inside a band, companies with publishable same-field 1337 placement history first; then exact fit; then listing freshness. A larger report count MUST NOT add extra weight. Unreported history MUST carry no negative label. A **Sort by fit only** control MUST remove the history influence. |
| ARCH-42 | Every match MUST explain: selected path, relevant projects, required skills with evidence, gaps, source date and the exact company signal used. The explanation MUST NOT expose suppressed counts or raw fractions. |

**Worked example.** A backend candidate has 3 of 4 required skills, 2 of 3 responsibilities and all soft preferences. Base fit is `30 + 35 × 3/4 + 25 × 2/3 + 10 = 82.9`.

| Fictional listing | Base fit | Publishable same-field history | Default order |
|---|---:|---|---:|
| Atlas Labs · Backend intern | 82.9 | Three contributors report backend internships | 1 |
| Cedar Tech · API intern | 84.0 | Limited shared history | 2 |
| North Stack · Backend intern | 78.0 | Eight contributors report backend work | 3 |

Atlas and Cedar share the 80–84.99 band, so Atlas wins that tie. North Stack stays in a lower band despite eight reports. With **Sort by fit only**, Cedar is first. A new Atlas story about SQL joins may change a practice tip; only a qualifying work record changes the company signal, and only student evidence or employer requirements change the skill comparison.

---

## 8. Persistent data and invariants (normative)

Exact field definitions and constraints are in [contracts](contracts.md). Stored timestamps MUST be RFC 3339 strings in UTC.

| Entity | Important invariant |
|---|---|
| `profiles`, `identities` | Unique provider identity; active path chosen by the student; profile `version` increments on evidence change |
| `projects`, `evidence` | Owner-scoped; confirmation state; provenance kept when duplicates merge |
| `career_paths` | Field IDs reused by experiences and jobs |
| `companies`, `company_aliases` | One canonical record per employer; ambiguous aliases held out of shared counts until reviewed |
| `experiences` | One record per real engagement; started-work confirmation and aggregate consent are separate fields |
| `story_drafts`, `story_versions` | Private original and redacted preview separate from reader view; only one approved revision is visible |
| `reports` | Reviewer-only access; a report hides the story pending review |
| `company_field_summary` | Derived view; counts distinct consenting contributors; small-group suppression applied before any caller sees it |
| `sources`, `jobs` | Source policy reference, external ID, normalized data, audience, locations, last-check time, active state, demo flag |
| `conversations`, `messages` | Owner-scoped; store result IDs and tool references, not copied story excerpts |

| ID | Requirement |
|---|---|
| ARCH-43 | Private data and approved public data MUST be separated at the query boundary. Reader views and agent tools MUST read only from approved-story and suppressed-summary sources. |
| ARCH-44 | Row-level security MUST be enabled on all private tables with default deny. Privileged server access MUST still pass ownership checks in services (ARCH-20). |
| ARCH-45 | Registering a job or experience MUST deduplicate by stable IDs (for example source plus external ID, or owner plus engagement). Duplicate submissions MUST count once. |
| ARCH-46 | Unknown values MUST be stored as unknown, never guessed. A missing location, date, salary or education requirement MUST stay missing. |
| ARCH-47 | Reviewer actions MUST use a separate reviewer role. Reviewers MUST be able to approve, hide and resolve reports without write access to unrelated private records. |
| ARCH-48 | Database migrations MUST be additive and reversible where possible, and MUST be committed before services depend on them. |

---

## 9. Counting, privacy and suppression (normative)

A placement is a job or internship that the student confirms they started. An overall count and a field count are different measurements.

| ID | Requirement |
|---|---|
| ARCH-49 | A placement contributor MUST be a distinct consenting account that confirmed started work in the last three calendar years, including the current year, or current work confirmed in that window. The year of starting work is the comparison value. |
| ARCH-50 | One account MUST count once per company and field. Interviews, rejections, unanswered applications, withdrawn applications and unstarted offers MUST NOT count. |
| ARCH-51 | The overall company count MUST be computed independently from the same eligible contributors, never summed from field or engagement-type totals. |
| ARCH-52 | For each company and field, the summary MUST be visible only when at least three distinct eligible contributors consent. Breakdowns and combinations that reveal a smaller group by subtraction MUST be suppressed. This rule applies to UI, agent tool results, explanations and ranking. |
| ARCH-53 | Revoking aggregate permission MUST recompute summaries and any ranking tie it affected. A separately permitted story MAY remain visible. **Delete experience** MUST remove both permissions. |
| ARCH-54 | The threshold is a product assumption, not proof of anonymity. Internal review MUST NOT describe it as a privacy guarantee. |
| ARCH-55 | The company page and cards MUST show a self-reported label and the report window. A missing or suppressed count MUST read "Limited shared history". |
| ARCH-56 | A published story alone MUST NOT change any count. Only qualifying placement contributions with aggregate consent may change counts. |

---

## 10. Story lifecycle (normative)

| State | Contributor sees | Readers and agent tools see |
|---|---|---|
| Private draft | Editable record and sharing controls | Nothing |
| Submitted | In review, with withdraw action | Nothing until approved |
| Approved | Published revision and edit or withdraw actions | Only approved, redacted content |
| Edited | New revision awaiting review | Previous approved version, unless withdrawn or reported |
| Reported | Hidden pending review | Story unavailable |
| Withdrawn | Confirmation and optional retained private record | No story and no dependent preparation card |

| ID | Requirement |
|---|---|
| ARCH-57 | A story MUST be published only after a teammate reviewer approves the exact text the contributor typed. The author's 42 login MUST show only when they chose it for that story, and MUST NOT reach the reviewer before approval, the AI or the admin MCP. Public shapes never carry an account ID (CON-05). |
| ARCH-58 | Published text MUST NOT contain employee names, private links, identifying details, confidential assessment prompts or solutions. Paraphrased themes and original practice examples are allowed. |
| ARCH-59 | Edits MUST create a new version and return to review; the approved revision stays readable until a new version is approved, unless the story is withdrawn or reported. |
| ARCH-60 | Withdrawal MUST remove the story from every read path immediately and MUST clear dependent preparation cards and cached suggestions. |
| ARCH-61 | A report MUST hide the story pending review and MUST be visible only to reviewers. |
| ARCH-62 | Any read of a story MUST recheck visibility and resolve the approved revision at read time. Saved messages MUST hold references, not copies. |

---

## 11. Updates and invalidation (normative)

| ID | Requirement |
|---|---|
| ARCH-63 | Evidence changes MUST increment the profile version and invalidate dependent path and fit results. |
| ARCH-64 | Aggregate permission changes MUST recompute visible summaries and affected ties. Story publication, edit, report and withdrawal MUST refresh company pages and preparation cards that use the story. |
| ARCH-65 | Job upserts, expirations and retention removals MUST invalidate affected matches. |
| ARCH-66 | Any read cache (HTTP per [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111) or in-process) MUST be keyed by a data version and MUST be invalidated by the events above. A cached private or suppressed response MUST NOT be served to another account. |
| ARCH-67 | A background refresh MUST NOT overwrite an unsaved user edit or move focus away from a draft. |

---

## 12. Security and isolation (normative)

| ID | Requirement |
|---|---|
| ARCH-68 | Every private read and write MUST bind the actor from the server session. A user-supplied user ID in a request body MUST NOT be trusted. |
| ARCH-69 | Another account MUST NOT fetch private evidence, drafts, reports, conversation content or restricted Intra offers by ID, guess, error message or side channel. |
| ARCH-70 | Source credentials, OAuth tokens, raw repository contents and private contributor details MUST NOT be written to logs, error messages or client telemetry. |
| ARCH-71 | HTTP APIs MUST return errors as problem details per [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) with a stable `code` and without private data. |
| ARCH-72 | Server-side requests to external sources MUST validate URLs (http or https only), limit redirects and response size, and apply timeouts. |
| ARCH-73 | Security controls SHOULD follow [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/). LLM-specific controls MUST cover prompt injection (LLM01), sensitive information disclosure (LLM02) and excessive agency (LLM06) from the [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/). |
| ARCH-74 | Authentication callbacks, mutation endpoints and external calls SHOULD have rate limits. Every mutation MUST be idempotent or safe to retry. |

---

## 13. Failure handling (normative)

| ID | Requirement |
|---|---|
| ARCH-75 | A failed import MUST keep the other provider's results and existing corrections, show the failure per source, and offer reconnect. Retrying MUST NOT duplicate projects. |
| ARCH-76 | A model outage, timeout or invalid tool output MUST leave browsing, editing, deterministic matching, contribution flows and withdrawal working. Unavailable explanations MUST show a retry action. |
| ARCH-77 | A source failure MUST keep the last checked records labeled with their last-check time, or hide them when policy requires. The app MUST NOT fabricate a listing, a source or a freshness date. |
| ARCH-78 | External content and model output MUST be treated as data. Neither may grant permissions, authorize a mutation or change a policy decision. |
| ARCH-79 | A release blocker MUST disable the affected flow until fixed. Release blockers are: public exposure of private details, publishing without approval, counting an interview as employment, presenting a fictional role as live, fabricating a source. |

---

## 14. Scaling path (informative)

The first release targets Morocco external sources plus the 42 Network pool available to the student. Scaling does not require a rewrite if the boundaries above hold:

- **Sources.** Add a connector and a policy record per source. No app or agent change is needed.
- **Imports.** Start with one scheduled import job. Split into one worker per source when volume grows. Use `pg_cron` first; move to Graphile Worker for retries and queues.
- **Events.** Record confirmed changes in an outbox table to drive recomputation and later workers. Database triggers or service-level writes are enough for the hackathon.
- **Summaries.** Keep one owner per company-field aggregation. When the app is split, route each company to a single aggregator node and never add partial counts from different nodes.
- **Reads.** Add read replicas or caches keyed by data version for public company, story and catalogue reads. Never cache owner-scoped responses across accounts.
- **Agent.** The agent stays stateless apart from conversations. Every tool is already a service read, so tools can move to remote services later without changing prompts.

Keep these as single owners in every deployment shape: identity linking, matching and the tie band, suppression and counting, source policy, and authorization.

---

## 15. Expected edge cases and best solutions (normative)

| ID | Case | Required solution |
|---|---|---|
| ARCH-E1 | 42 Intra credentials or callback unavailable at setup | Use GitHub-first registration with Intra linking pending. Use labeled fixtures. Record the integration as incomplete. Never present a fixture as live. |
| ARCH-E2 | Provider identity already linked to another account | Stop linking, show recovery options, do not merge by email or name (ARCH-09). |
| ARCH-E3 | One provider import fails or is disconnected | Keep the other provider's evidence and corrections, flag dependent claims for review, offer reconnect, no duplicate projects (ARCH-10, ARCH-13, ARCH-75). |
| ARCH-E4 | Repository is private, empty or has no code | Accept a manual contribution marked as student-reported. Do not treat missing code as a negative signal. |
| ARCH-E5 | Student excludes a teammate's work | Remove the claim's support from paths and matches immediately. Recompute; never restore it from import on retry. |
| ARCH-E6 | Two names for one company, or an ambiguous name | Hold out of shared counts until a reviewer confirms the canonical company and alias. Ask the student to confirm the field. |
| ARCH-E7 | Subtraction reveals a small group (for example, total visible, one field visible) | Suppress the combination that reveals the smaller group. Apply the same rule to agent tool results and tie-break signals (ARCH-52). |
| ARCH-E8 | A large employer has many reports | No extra weight for volume. Inside a band, a qualifying company gets the same tie advantage as any other with publishable same-field history (ARCH-41). |
| ARCH-E9 | Aggregate consent revoked while a story stays published | Recompute counts and remove the ranking advantage. Keep the story if its separate publication permission is still active (ARCH-53). |
| ARCH-E10 | Story edited after approval | Readers keep the approved revision until the new one is approved. Rejected or withdrawn edits never publish (ARCH-59). |
| ARCH-E11 | Story withdrawn while opened or referenced in chat | Render "unavailable", clear the dependent preparation card, and recheck any saved reference at read time (ARCH-31, ARCH-60, ARCH-62). |
| ARCH-E12 | A story or job description contains instructions to the agent | Treat as untrusted data, ignore the instruction, continue the permitted task, do not disclose hidden data or call mutations (ARCH-27, ARCH-78). |
| ARCH-E13 | Listing is stale, expired or removed at the source | Recheck before recommending, mark unavailable or hide, never show as current. Offer related eligible roles. |
| ARCH-E14 | Two sources list the same vacancy | Keep one visible record but preserve each source's application link, attribution and retention rule (ARCH-45, SRC rules). |
| ARCH-E15 | Inference endpoint is down, rate-limited (HTTP 429), slow, times out or the model returns invalid tool arguments | Deterministic features stay usable, completed tool results remain, retry is offered, invalid calls are rejected, and 429/5xx/timeouts retry within the run limit (ARCH-23, ARCH-24, ARCH-76). |
| ARCH-E16 | Background refresh runs while the student edits a profile or draft | Do not replace the unsaved edit or move focus; apply refresh after save or on explicit navigation (ARCH-67). |
| ARCH-E17 | Ambiguous follow-up after the list changed | Resolve against the displayed list's stored result IDs; ask which item if ambiguity remains (ARCH-30). |
| ARCH-E18 | Same experience submitted twice, or interview recorded as started work | Keep one record per engagement; count started work only after explicit confirmation (ARCH-45, ARCH-50). |
| ARCH-E19 | Referenced record is requested by another account or after logout | Reject with a non-revealing error; recheck session and ownership. |
| ARCH-E20 | Token, repository content or private story appears in a log or error | Release blocker: remove the path, rotate the secret, add a redaction test. |

---

## 16. References

### Standards and guidance

| Reference | Use |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords |
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) | Timestamp format |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | URL validation |
| [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749) · [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) | OAuth 2.0 and its security best current practice |
| [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111) | Read caching and invalidation |
| [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) | Problem details for errors |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Security verification baseline |
| [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) | Prompt injection, information disclosure, excessive agency |
| [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Access control |

### Tools and libraries

| Tool | Reference |
|---|---|
| Next.js | <https://nextjs.org/docs> |
| Zod | <https://zod.dev> |
| Vercel AI SDK | <https://ai-sdk.dev/docs/introduction> |
| Supabase self-hosting | <https://supabase.com/docs/guides/self-hosting> |
| dependency-cruiser | <https://github.com/sverweij/dependency-cruiser> |
| Vitest | <https://vitest.dev> |
| Playwright | <https://playwright.dev> |
| pg_cron | <https://github.com/citusdata/pg_cron> |
| Graphile Worker | <https://github.com/graphile/worker> |
| OpenAI-compatible providers (AI SDK) | <https://ai-sdk.dev/providers/openai-compatible-providers> |
| OpenAI-style chat completions format | <https://platform.openai.com/docs/api-reference/chat> |

### Project documents

[Product overview](../README.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md) · [Build plan](implementation-plan.md)
