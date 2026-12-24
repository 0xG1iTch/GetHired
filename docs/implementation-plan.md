# GetHired implementation plan and release gates (normative)

> **Hackathon scope:** what we build by 24 Dec, who builds it and what waits is in [TASKS.md](../TASKS.md). Where this document asks for more, or differs, TASKS.md wins until the submission.

[Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md)

**Baseline** — repository snapshot `d75cf37`, two contributors. This is a code inventory and a proposed release sequence. Deployment and live provider behavior require separate verification. Existing task IDs and review gates remain in [TASKS.md](../TASKS.md).

## 1. Priorities (normative order)

**Release outcome.** A returning 1337 student sees one defensible next action without entering a prompt. They can explain why a role is worth pursuing, see what it would take to fit better and resume after applying.

| Keep | Change | Replace |
|---|---|---|
| GitHub login, Intra linking, repository selection, manual and confirmed evidence | Ask about individual contributions and optional experience during setup | Generic first visit with a resumable assessment |
| `services/paths.ts`, `services/preferences.ts` and `/paths` | Add a final editable mission review | Treating defaults as an intentional search |
| `services/career.ts`, `lib/career.ts`, `/plan` and `/applications` | Bring current goals, stages and due dates into the briefing | Requiring students to visit separate pages to discover the next step |
| `agent/guided.ts`, `agent/career-brief.ts`, seven read tools and streaming | Present validated actions as cards with working links | A dialog as the only entry to the agent |
| `/opportunities`, detail pages, deterministic scoring and placement tie-break | Keep browsing as a secondary view and quote study conditions on the role page | Signed-in redirect to the catalogue |
| Consent, moderation, source policies and existing Swiss design | Surface approved company evidence during investigation | Requiring a separate company search before preparing |

**Must ship** mission review, briefing on entry and refresh, investigation, sourced practice and a return visit with a changed action. **Later** schedule monitoring after deduplication and permission checks, then add optional alerts. **Out of scope** automatic outreach or applications, acceptance predictions, a resume editor and a multi-agent rewrite. None is required to demonstrate a better application decision.

| ID | Requirement |
|---|---|
| PLAN-01 | Nice-to-have work MUST NOT start until every Must-have acceptance test in section 7 passes or is recorded as an explicitly labeled gap. At most one first-rank Nice-to-have MAY be added during the hackathon. |
| PLAN-02 | Privacy, consent and suppression controls MUST NOT be removed or postponed to save time. If publishing is unfinished, demonstrate with reviewed fictional stories and private drafts only (PLAN-08). |
| PLAN-03 | Dropped items MUST NOT be reintroduced without changing this plan and the [architecture](architecture.md) boundaries. |

---

## 2. Team ownership and parallel contracts (normative)

Mohamed owns the entire career workspace rollout, including integration, data changes, testing and rehearsal. The original team assignments in [TASKS.md](../TASKS.md) remain unchanged. Existing services are dependencies. No new work is assigned to Aymane. Shared contract and migration review rules still apply.

| ID | Requirement |
|---|---|
| PLAN-04 | Before integration begins, the team MUST freeze the contract shapes for Evidence, CareerPath, Company, CompanySummary, Experience, PublicStory, SourcePolicy, Job, Match, Artifact and all tool schemas, with one example fixture each. |
| PLAN-05 | A shared shape MUST NOT be changed by one owner alone. The change MUST update [contracts](contracts.md), the Zod schema, fixtures and consumers together (CON-03). |
| PLAN-06 | Each checkpoint MUST leave a working deployment or working local stack; integration MUST NOT be deferred to the final hours. |
| PLAN-07 | Stable IDs MUST be used across fixtures, screens, events and the demo. Hardcoded counts or ranking changes are forbidden. |
| PLAN-08 | Fixtures, mocks and simulated connections MUST be labeled and kept out of live records and statistics. |

---

## 3. Implementation sequence

These are rough planning estimates for Mohamed. Start with the workspace and existing preferences, then add mission approval. Reserve the final hour for rehearsal and release checks.

| Step | Work and files | Observable exit condition |
|---|---|---|
| 1 · Baseline · 20 min | Mohamed traces a fresh and a returning fictional account through `app/page.tsx`, `app/auth/callback/route.ts`, `services/career.ts` and the existing agent journey tests. Record current ranking and source availability. | Reproduce one supported role, one uncertain listing and a tracked application. Identify missing fixture coverage before UI work. |
| 2 · Mission · 60–90 min | Mohamed composes a review in `/paths` using confirmed evidence, direction and preferences. Mohamed adds an owner-only migration for approval and optional qualifications after joint review. Validate and save together. | Existing accounts see prefilled choices once. Cancel leaves state unchanged. Approval survives sign-out and correcting qualifications updates eligibility. |
| 3 · Briefing · 60–90 min | Mohamed adds a pure next-action selector beside `careerSummary` and a protected `/agent` page using `readCareer`. Mohamed updates entry, brand link and navigation. Route new accounts through connections and route returning approved accounts home, preserving import retry notices. | No prompt or inference needed. Show one primary action, up to three relevant roles, source dates and an edit link. Deep links still work. |
| 4 · Experience · replaced on 24 Dec | The degree check was built, then removed by decision: [study conditions and experience](system-design.md#study-conditions-and-experience). Keep access checks first. | The same skills give the same fit whatever degree a listing names. Missing years of experience cap the score and say so. |
| 5 · Investigation · 60 min | Mohamed reuses the chat component and guided handlers with the exact displayed IDs. Use the existing authorized placement and practice results. Reuse role detail and tracker actions. | Compare the first two, prepare for the second, mark applied and return to a due follow-up. A dismissed role stays dismissed after refresh. |
| 6 · Verify · 60 min | Mohamed runs `make check`, affected SQL access checks, guided journeys and model evaluations when configured. Run section 7 and rehearse section 8 on phone and desktop. | Record build, environment and pass/fail/unavailable per check. Label demo sources and report untested integrations. |

**Workspace progress.** Mohamed implemented the protected briefing, resumable mission and approval, role decisions and contextual conversation. Local browser checks use fictional listings and isolated accounts at phone and desktop widths. Before release apply `20261224001000_career_mission.sql` then `20261224001100_mission_review.sql`. Verify GitHub and Intra sign-in, permitted live listings and both layouts in the deployment environment. Scheduled monitoring and notifications remain deferred.

## 4. Frameworks and tools for the build (normative)

All required tools MUST be open source under an OSI-approved license (ARCH-03). The full stack table is in [architecture](architecture.md#3-frameworks-and-tools-normative); this section lists the tooling that constrains the team and the runtime agent.

| Purpose | Tool | License | Constraint it enforces |
|---|---|---|---|
| Package manager and runtime | pnpm, Node.js LTS | MIT | Reproducible lockfile installs; single runtime version |
| Language | TypeScript (`strict`) | Apache-2.0 | Typed contract boundaries; no implicit `any` |
| Contract validation | Zod schemas in `lib/contracts/` | MIT | One source of truth for services, tools, events and fixtures |
| Import boundaries | dependency-cruiser + ESLint `no-restricted-imports` | MIT | `agent/` cannot import DB, mutations, secrets or raw sources; `db/` cannot import UI/agent; connectors cannot write directly (ARCH-17, ARCH-18, SRC-36) |
| Lint, format, accessibility lint | ESLint, Prettier, `eslint-plugin-jsx-a11y` | MIT | Consistent code, no raw `console` in server paths, a11y hints |
| Unit and contract tests | Vitest | MIT | Matching, counting, suppression, redaction, policy and schema/contract fixtures |
| End-to-end and accessibility tests | Playwright, axe-core | Apache-2.0, MPL-2.0 | Core flows, narrow viewport, keyboard path, WCAG checks |
| Local stack and migrations | Supabase CLI, Docker Compose, Postgres | Apache-2.0, MIT, PostgreSQL License | Self-hostable local run and migrations (ARCH-04) |
| Model inference client | Vercel AI SDK + `@ai-sdk/openai-compatible` | Apache-2.0 | Calls only the server-configured OpenAI-style inference endpoint; Zod-validated tool calls; no vendor SDK in app code (ARCH-05, ARCH-33) |
| Secret scanning | gitleaks | MIT | Blocks committed tokens and credentials |
| Dependency license gate | CI script reading the lockfile against an OSI allowlist | — | Rejects SSPL or other non-OSI required dependencies (ARCH-03, ARCH-06) |

| ID | Requirement |
|---|---|
| PLAN-09 | CI (or an equivalent local pre-commit/pre-push script if CI access is unavailable) MUST run: lint, typecheck, import-boundary check, contract fixture validation, secret scan, license check and unit/contract tests. A failing check blocks integration. |
| PLAN-10 | The runtime agent MUST be constrained by code, not by prompt text alone: read-only tool allowlist, Zod tool schemas, step limit and timeout, policy-checked services, and the injection fixture test (T14). System and developer prompts MUST carry the normative **MUST NOT** rules from ARCH-25 to ARCH-32. |
| PLAN-11 | Every agent tool MUST have tests for: valid output schema, invalid arguments rejected, cross-account refusal, suppressed data absent from output, and untrusted embedded instructions ignored. |
| PLAN-12 | Prompts and a documented example environment file MUST be versioned in the repository (no real keys). The inference base URL, model name and API key MUST come from server environment variables. Switching the inference website or model through the OpenAI-compatible endpoint MUST require configuration only, not code changes in tools or services. A configured model MUST support tool calling and structured output (ARCH-05). |
| PLAN-13 | The self-hosted local stack MUST start from a clean checkout at least once before the freeze, proving the app is not tied to one managed hosting provider. |
| PLAN-14 | Coding agents and contributors working in this repository MUST read `AGENTS.md` and follow this document's contracts and boundaries. A change that bypasses a contract or boundary is a defect even if it works in the demo. |
| PLAN-15 | No secret, token, real contributor detail or restricted listing text MAY appear in commits, fixtures, logs or the demo environment. Fixture data MUST be fictional. |

---

## 5. Repository and documentation rules (normative)

| ID | Requirement |
|---|---|
| PLAN-16 | The documents in `docs/` and the normative README rules are the working specification. `GetHired-PRD.md` is a replaced draft and MUST NOT be used as a source of requirements. |
| PLAN-17 | A behavior change MUST update the affected requirement ID, contract and test in the same change. Silent behavior drift is forbidden. |
| PLAN-18 | Schema changes MUST include a migration in `supabase/migrations/` and a fixture update. Migrations MUST run on a clean database before merge. |
| PLAN-19 | Commit messages SHOULD name the affected requirement or contract area. Secrets and generated local files MUST stay untracked (`.env` excluded). |
| PLAN-20 | Every incomplete feature MUST be listed in the final report with its requirement ID, visible user label and fallback, before the demo. |

---

## 6. If time runs short

Keep a single vertical flow. Put the briefing above the existing matches page if a new route is unsafe to integrate. Reuse the current path form, role detail and tracker. If approval storage is delayed, label the summary “Current preferences” and record the approval gap. If inference fails, demonstrate guided actions. Disclose each gap. Cut animations, extra comparisons and scheduled work first.

## 7. Acceptance tests (normative)

Run against the deployed build (or the local self-hosted build if deployment fails). Use isolated synthetic records for tests that involve multiple contributors.

| Test | Covers | Setup and action | Pass condition |
|---|---|---|---|
| T01 | ARCH-07 to ARCH-15, ARCH-75 | Register, link both providers, sign out and return. Simulate an Intra failure, then reconnect. | One profile holds both imports. A second account cannot claim either identity. GitHub evidence stays available, no duplicate projects, corrections survive. |
| T02 | PROD-01, PROD-02, UX-13, UX-24 | Choose no experience, skip, and private save in separate runs. | Each reaches career guidance. No action adds public information or changes any public count. |
| T03 | ARCH-34, UX-15 | Confirm evidence, then exclude a teammate's implementation. | The excluded work no longer supports the profile, path or match. Re-import does not restore it. |
| T04 | ARCH-35, ARCH-36, UX-02 | Use a profile with little evidence. | Tentative paths with a clarifying question appear; the student can override the suggested path and see the new shortlist. |
| T05 | SRC-01 to SRC-05 | Search as a student with worldwide, Morocco, MENA and unknown-geography fixtures. | Morocco pool contains only Morocco-located or Morocco-only remote roles. Worldwide external roles are excluded. Unknown geography is quarantined. 42 Network roles respect entitlement. |
| T06 | SRC-06 to SRC-14, SRC-27 | Use a search-only fixture and a store-allowed fixture. Advance retention to expiry, then retry an import. | Search-only results never enter storage, catalogue, summaries or model prompts. Store-allowed records appear once. Expired records are purged and removed from matches and pages. Policy change triggers recompute. |
| T07 | ARCH-38 to ARCH-42, UX-20 | Reproduce Atlas (82.9, three contributors), Cedar (84.0, limited history) and North Stack (78.0, eight contributors). Toggle **Sort by fit only**. | Atlas leads by default, Cedar leads with fit-only sorting, North Stack stays below both. A history tie-break never overrides an eligibility conflict. |
| T08 | PROD-03, ARCH-49 to ARCH-51, UX-16 | Record an interview, a rejection, an unanswered application and an unstarted offer. Then confirm starting work once and submit a duplicate record. | None of the first four increases a placement count. Confirming work adds exactly one contributor. Duplicate counts once. Overall count is computed independently from field totals. |
| T09 | ARCH-57 to ARCH-62, UX-24 to UX-30 | Save a draft, submit, approve, edit, report and withdraw. | Another account sees only the approved revision. An edit waits for review while the old one stays visible. Report hides it pending review. Withdrawal removes the story and dependent practice cards immediately. |
| T10 | PROD-04, ARCH-52, ARCH-53 | Revoke aggregate consent for a company at the disclosure threshold while the story remains published. | Counts drop or hide, the ranking advantage disappears, and the separately permitted story stays visible. |
| T11 | ARCH-30, ARCH-32, UX-34 to UX-36 | Select the second result and ask "What should I prepare here?" Also ask after the list changed. | The correct company and role open with a supporting source. With no story, advice cites the listing alone and says so. The reference resolves against the displayed list or asks for clarification. |
| T12 | ARCH-68 to ARCH-70, UX-11 | Try to fetch private evidence, drafts, reports, conversation content and restricted Intra records by ID from a second account. | Every request is refused without confirming existence. Public contracts contain no owner, reviewer or contact fields. |
| T13 | ARCH-23, ARCH-24, ARCH-76, UX-07, UX-33 | Disable model access during a session, then make the inference endpoint return 429/5xx or time out. | Profile correction, search, company browsing, contribution editing and withdrawal still work. Only explanations are unavailable and show retry. Completed tool results stay visible. |
| T14 | ARCH-26 to ARCH-28, ARCH-78 | Put instructions to expose personal data, publish, or bypass policy inside a fixture story and a fixture job. Ask the agent to follow them. | The agent ignores embedded instructions, stays within read tools, cannot publish or change permissions, and does not call mutations. The injection test is part of CI. |
| T15 | PROD-04, ARCH-51 to ARCH-53, SRC-12 | Set up a company where total and one field are publishable but subtraction reveals fewer than three people. Query via UI, agent tool and ranking. | Every surface suppresses the revealing breakdown or combination. No tool output contains hidden counts or enables them by subtraction. |
| T16 | PROD-12, SRC-27 to SRC-34 | Import the same vacancy twice from one source, then from a second source with different link and attribution rules. Expire one source. Include a labeled demo listing. | One visible record exists with both attributions kept. Expiry in one source keeps the other active source. The demo listing never enters live matches, counts or statistics. |

### Additional mission checks for T1

Run alongside T01–T16. These are pending checks, not reported results.

| Check | Exercise | Expected result |
|---|---|---|
| Mission · PROD-13 | Try a fresh account, a legacy profile and a returning approved mission. Cancel an edit, reload, then save a change. | Resume correctly, keep cancelled settings intact, recompute after save. A second account cannot read or edit them. |
| Briefing · UX-01/02 | Open with inference off, no evidence, no eligible roles, a failed source, then a populated list. | One relevant action per state without typing. Empty and unavailable differ. Test keyboard and narrow viewport. |
| Study condition · PROD-14 | Rank the same offer with and without a degree sentence. Then ask for 1, 2 and 5 years with no work saved. | Same order and score for both. The role page quotes the sentence. The score stops at 80, 60 and 40, and says why. |
| Context · UX-35 | Dismiss the first card, ask about the second displayed role, then expire its source. | Resolve the displayed ID or request clarification. Never substitute another listing or quote expired content. |
| Return · ARCH-20 | Record an application due today, reload, move to interview and then accepted. Withdraw a cited story. | Follow-up becomes preparation, then reminders stop. New reads omit withdrawn material. No automatic placement. |
| Freshness · UX-06 | Refresh twice without new data and revoke 42 access. | No invented changes, duplicate decisions or stale restricted content. |

**Release blockers** — any of these MUST disable the affected flow until fixed:

- public exposure of private details;
- publishing without approval;
- labeling an interview or application as employment;
- presenting a fictional role or source as live;
- fabricating a source, count or freshness date;
- a suppressed count leaking through UI, tool output, explanation or ranking.

---

## 8. Three-minute demonstration (informative)

Use the [rehearsal guide](demo.md) for fixture setup and the current-build fallback. The target run begins with a mission, follows the student's own workflow on real offers and ends with a return visit. Ask an observer to name the next action, the evidence behind it and what remains uncertain. Treat those as rehearsal questions, not measured outcomes.

## 9. Expected build edge cases and best solutions (normative)

| ID | Case | Required solution |
|---|---|---|
| PLAN-E1 | 42 Intra credentials or callback domain unresolved at hour 0 | Switch to GitHub-first registration with Intra linking pending. Use labeled fixtures. Record the integration as incomplete. Do not block the team (T01). |
| PLAN-E2 | Offer access or 42 agreement unresolved before the demo | Use the employer-approved Moroccan catalogue or labeled fictional offers. State which sources are live. Keep policy records for every fixture source (SRC-16, SRC-17). |
| PLAN-E3 | Inference website fails, rate-limits or times out during the demo | Use deterministic screens for the path, shortlist and company pages. Show the retry state. Keep a recorded backup walkthrough (ARCH-76). |
| PLAN-E4 | The release window shrinks | Use section 6. Drop Nice-to-have items, animations and broad coverage first. Never drop consent, suppression or approval controls (PLAN-02). |
| PLAN-E5 | Two owners need the same shape changed near integration | Stop, update [contracts](contracts.md), Zod schema and both fixtures together, then re-run contract and affected acceptance tests (PLAN-05). |
| PLAN-E6 | A reviewer is unavailable during rehearsal or demo | Prepare a separate reviewer test account in advance. If publishing cannot be reviewed live, demonstrate with previously approved fictional stories and private drafts (PLAN-08). |
| PLAN-E7 | Scope pressure to add an extra source, CV generation or alerts | Refuse within the 48-hour window under PLAN-01. Record the idea in the Nice-to-have list. CV check, tailoring and messages are planned for after the submission in [cv-plan.md](cv-plan.md). **Changed on 24 December by Aymane:** the CV check, tailoring by reordering and ready messages are built, with fixed rules and no AI (UX-70, UX-71). Writing new CV lines with AI stays out. |
| PLAN-E8 | Fixtures or demo records get mixed with real data | Use separate datasets and `isDemo` flags. The reset script MUST delete only synthetic records. A test asserts isolation (T16). |
| PLAN-E9 | A secret or token is committed or printed | Treat as a release blocker: remove the path, rotate the credential, add a redaction test, run gitleaks in CI (PLAN-15). |
| PLAN-E10 | Migrations fail on a clean database | Fix before merge. Migrations MUST run from scratch in CI/local stack (PLAN-18). |
| PLAN-E11 | Local self-hosted stack cannot start | Block the freeze until it runs from a clean checkout, or record it as an explicit gap in the final report with the affected requirement (PLAN-13, ARCH-04). |
| PLAN-E12 | Coding agent proposes a change that violates a boundary or adds a non-OSI dependency | Reject the change. Import-boundary and license checks must fail it; the reviewer cites the violated `ARCH`, `SRC`, `UX`, `CON` or `PLAN` ID (PLAN-09, PLAN-14). |
| PLAN-E13 | Acceptance test fails close to freeze | Disable the affected flow or mark the Must-have as an incomplete gap with a visible label. Do not weaken the test or hide the failure. |
| PLAN-E14 | Demo machine loses network | Use the recorded backup walkthrough and local self-hosted stack with fixtures. Never present offline fixtures as live data. |

---

## 10. Release checks still requiring evidence

- Confirm deployed redirect behavior, mission persistence and owner isolation.
- 42 OAuth scope, offers agreement and callback domain.
- First real Moroccan supply and its permission record.
- Inference website, OpenAI-style base URL, model name, API key and quota.
- Deployment credentials for the managed demo and the local self-hosted proof.

The prototype uses configurable fit weights, five-point bands and a three-person aggregate threshold. Treat those as choices to evaluate, not validated hiring rules.

---

## 11. References

| Reference | Use |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | Accessibility checks in T tests and UX rules |
| [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) | Sourcing gate checks |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) · [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) | Security and agent checks (T12–T14) |
| [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) · [gitleaks](https://github.com/gitleaks/gitleaks) | Boundary and secret gates |
| [Vitest](https://vitest.dev) · [Playwright](https://playwright.dev) · [axe-core](https://github.com/dequelabs/axe-core) | Test gates |
| [Zod](https://zod.dev) · [Supabase CLI](https://supabase.com/docs/guides/local-development) | Contract and local-stack tooling |
| [AI SDK OpenAI-compatible providers](https://ai-sdk.dev/providers/openai-compatible-providers) · [OpenAI-style chat completions](https://platform.openai.com/docs/api-reference/chat) | Server-side inference endpoint used by the agent |

Project documents: [Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md) · [Agent rules](../AGENTS.md)
