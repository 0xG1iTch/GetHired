# GetHired implementation plan and release gates (normative)

> **Hackathon scope:** what we build by 24 Dec, who builds it and what waits is in [TASKS.md](../TASKS.md). Where this document asks for more, or differs, TASKS.md wins until the submission.

[Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md)

**Status** — proposed plan. Checkboxes describe pending work. No code exists yet.
**Conventions** — [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) keywords apply. Requirement IDs use the prefix `PLAN`; acceptance tests use `Tnn`. Team owners are `A`, `B`, `C` and `D`.
**Assumption** — four teammates and 48 elapsed hours. Confirm event rules and team availability before using the schedule. A 24-hour fallback is in section 6.

---

## 1. Priorities (normative order)

| Priority | Scope |
|---|---|
| Must have | Registration, Intra and GitHub linking, editable evidence |
| Must have | Optional early experience entry, canonical companies and fields |
| Must have | Career suggestions and editable preferences |
| Must have | Approved offer source, geography and access filters, explainable ranking |
| Must have | Company pages, story review, publication and withdrawal |
| Must have | Contextual agent and one sourced practice suggestion |
| Nice to have, first | Conversational story interview |
| Nice to have, later | Scheduled discovery, notifications, additional feeds |
| Nice to have, later | CV/PDF, saved roles, comparisons, application tracker |
| Nice to have, later | Mock interviews, quests, Bac+5 aggregates, alumni Q&A |
| Dropped | Automatic submission, acceptance predictions, company star rankings |
| Dropped | Mandatory reviews, credits, unauthorized scraping, confidential assessment banks |

| ID | Requirement |
|---|---|
| PLAN-01 | Nice-to-have work MUST NOT start until every Must-have acceptance test in section 7 passes or is recorded as an explicitly labeled gap. At most one first-rank Nice-to-have MAY be added during the hackathon. |
| PLAN-02 | Privacy, consent and suppression controls MUST NOT be removed or postponed to save time. If publishing is unfinished, demonstrate with reviewed fictional stories and private drafts only (PLAN-08). |
| PLAN-03 | Dropped items MUST NOT be reintroduced without changing this plan and the [architecture](architecture.md) boundaries. |

---

## 2. Team ownership and parallel contracts (normative)

| Owner | Work | Owns contracts | First handoff |
|---|---|---|---|
| A · Identity and profile | Sessions, provider links, imports, contribution review | Profile, Identity, Project, Evidence, profile actions | One student profile with real source statuses |
| B · Community | Companies, experience form, grouped counts, stories, moderation | Company, CompanySummary, Experience, StoryDraft, StoryVersion, PublicStory, Report, community actions and events | Private save and an approved-only company view |
| C · Agent and matching | Source adapters, policy checks, scoring, tool contracts | CareerPath, PathSuggestion, SourcePolicy, Job, Match, PracticeSuggestion, tool schemas and chat events | Deterministic shortlist and one streaming tool result |
| D · Interface and integration | Navigation, panels, chat, deployment and rehearsal | SelectedContext, Message, Artifact, WorkspaceState, component registry, mock stream | Deployed shell with fixture-backed screens |

Shared types are defined in [contracts](contracts.md). The parallel workflow:

1. At hours 0–3, all owners read [contracts](contracts.md) and confirm the schemas and fixture set they own and consume.
2. Each owner builds only against contracts and fixtures, never against another owner's unfinished code (CON-09).
3. Each owner publishes their fixtures at the checkpoint listed in [contracts](contracts.md#9-fixtures-and-parallel-work-normative).
4. At each checkpoint, owners integrate against the real service behind the same contract. A fake MUST validate outputs against the same schemas (CON-12).

| ID | Requirement |
|---|---|
| PLAN-04 | Before integration begins, the team MUST freeze the contract shapes for Evidence, CareerPath, Company, CompanySummary, Experience, PublicStory, SourcePolicy, Job, Match, Artifact and all tool schemas, with one example fixture each. |
| PLAN-05 | A shared shape MUST NOT be changed by one owner alone. The change MUST update [contracts](contracts.md), the Zod schema, fixtures and consumers together (CON-03). |
| PLAN-06 | Each checkpoint MUST leave a working deployment or working local stack; integration MUST NOT be deferred to the final hours. |
| PLAN-07 | Stable IDs MUST be used across fixtures, screens, events and the demo. Hardcoded counts or ranking changes are forbidden. |
| PLAN-08 | Fixtures, mocks and simulated connections MUST be labeled and kept out of live records and statistics. |

---

## 3. Schedule

### Hours 0–3 — Resolve access and freeze the demo

- [ ] **A** tests GitHub registration and 42 linking, confirms actual project fields and records callback requirements.
- [ ] **C** tests the authorized offers route and documents audience, retention and permitted uses. Selects an employer-approved catalogue if Intra offer access is unresolved.
- [ ] **B** prepares company aliases, role fields and consent states with fixtures.
- [ ] **D** deploys the shell, configures two test accounts and isolates fictional records from live sources.
- [ ] All owners review [contracts](contracts.md) and publish the first fixtures (CON-09).
- [ ] Agree on one student, two close job matches and one company with insufficient shared history.

**Exit condition** — the team knows which integrations are live and which need fixtures. No one waits for a broad scraper or paid data purchase. Both provider statuses and contract fixtures are known. Every teammate can use the same two companies, role IDs and example student.

### Hours 3–9 — Ship the first working flow

- [ ] **A** imports a selected project and keeps each provider's status independent.
- [ ] **B** builds the early experience prompt, skip route and private record save.
- [ ] **C** imports a small offer catalogue with provenance, visibility, country and expiry. Returns one shortlist through an agent tool.
- [ ] **D** renders profile and job results from typed artifacts. Adds selected-object context to chat requests.

**Exit condition** — a student can register, skip experience collection and see a real tool result. A second account cannot access the first account's private profile.

### Hours 9–17 — Make recommendations personal

- [ ] **A** adds contribution confirmation, source inspection and manual correction.
- [ ] **C** implements a small career catalogue, hard filters, weighted matching and same-field company ties.
- [ ] **B** calculates distinct consenting placement contributors and suppressed summaries. Interview-only and unstarted-offer records never count as employment.
- [ ] **D** connects path selection, preferences, scope tabs, shortlist and role details.

**Exit condition** — removing HTTP evidence changes the comparison. External worldwide jobs are rejected while eligible worldwide Intra offers follow the source's audience rules.

### Hours 17–25 — Complete company experiences

- [ ] **B** adds story preview, submission, reviewer approval, reporting, revisions, withdrawal and separate aggregate consent.
- [ ] **C** wires company retrieval and practice suggestions with source references.
- [ ] **A** checks private data access and reconnection behavior.
- [ ] **D** preserves shortlist position when opening a company and refreshes relevant data after publication.

**Exit condition** — an approved interview story improves preparation without changing employer requirements or placement counts. A placement contribution can separately affect a close ranking tie. Revoking the relevant permission reverses each effect.

### Hours 25–34 — Verify the MVP

- [ ] Run all acceptance tests in section 7 on the deployed build.
- [ ] Review the wording of every recommendation. Remove unsupported claims about hiring, company preference or applicant ability.
- [ ] Test no stories, no offers, unknown geography, expired jobs, conflicting reports, stalled imports, alias collisions, provider failure and an unavailable model.
- [ ] Inspect a narrow screen and keyboard navigation. Keep forms usable with chat closed.
- [ ] Have one newcomer and one contributor complete their journeys. Fix unclear decisions and unsupported wording.

**Exit condition** — every Must-have requirement works or is explicitly recorded as incomplete. An incomplete integration stays visibly labeled in the demo.

### Hours 34–40 — Add one improvement

- [ ] If the core is stable, add the conversational story interview using the same private draft and approval actions.
- [ ] Ask only for missing fields. Preserve the contributor's meaning and validate quoted text against their answers.
- [ ] Otherwise use this time to resolve the weakest existing flow.
- [ ] Save a stable deployment and record a backup walkthrough.

**Exit condition** — all Must-have tests pass; a backup demo path exists on a stable deployment or recorded walkthrough.

### Hours 40–48 — Freeze and present

- [ ] Stop feature additions and reset only synthetic test records.
- [ ] Recheck listing URLs, source labels, last-check dates and the real integration status.
- [ ] Rehearse with a presenter, a contributor account and a reviewer.
- [ ] Prepare the deployment URL, repository and event submission materials.

**Exit condition** — a complete rehearsed demo, a short list of live integrations, and a written list of incomplete features and labeled fixtures.

---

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

## 6. 24-hour fallback (informative)

If only 24 hours are available:

| Hours | Deliverable |
|---|---|
| 0–3 | Provider checks, deployed shell, shared schemas and isolated fixtures |
| 3–8 | Profile import, early experience prompt, private save and skip |
| 8–14 | Three path definitions, one permitted shortlist and a company view |
| 14–19 | Contextual agent, reviewed story, sourced practice tip and withdrawal |
| 19–24 | Access and geography checks, fixes and rehearsal |

Drop all Nice-to-have features, custom animations and broad source coverage first. Preserve privacy controls. If publication controls are unfinished, show reviewed fictional stories with private drafts and mark publishing incomplete (PLAN-08). Mark M06-style publishing as incomplete rather than opening unreviewed submissions.

---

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

**Release blockers** — any of these MUST disable the affected flow until fixed:

- public exposure of private details;
- publishing without approval;
- labeling an interview or application as employment;
- presenting a fictional role or source as live;
- fabricating a source, count or freshness date;
- a suppressed count leaking through UI, tool output, explanation or ranking.

---

## 8. Three-minute demonstration (informative)

| Time | Action | What judges see |
|---|---|---|
| 0:00–0:25 | Show connected Intra and GitHub sources. Skip experience sharing as a first-time applicant. | No contribution barrier. Personal contribution is distinct from a team project. |
| 0:25–0:55 | Confirm HTTP parsing, explore two paths, choose backend. | The student can trace and correct the recommendation. |
| 0:55–1:25 | Ask for paid internships and inspect the two closest matches. | Cedar leads on fit. Atlas has limited shared history. |
| 1:25–1:55 | A second user opts in to a fictional started backend internship at Atlas. Refresh the shortlist. | Atlas reaches three distinct reported placements and wins the close tie. Both base fit scores stay fixed. |
| 1:55–2:35 | Open Atlas, ask what to practice, and show a previously approved interview story about SQL joins. | The suggestion links to a specific story. The student sees which requirements came from the vacancy. |
| 2:35–3:00 | Show **Sort by fit only**, the **Open original offer** link and **Share experience**. | Students control the ranking and can later help the next applicant. |

Use the stored count in every screen. Never hardcode a count or ranking change. Clearly label synthetic data and any simulated connection. Do not claim a real hire or a live source that has not been tested.

### Success targets (rehearsal goals, not measured outcomes)

| Measure | Target | How to check |
|---|---|---|
| Time to useful shortlist | Under three minutes after sign-in on the prepared dataset | Time a first-time student choosing a path and opening an explained match |
| Time to contribute | Under one minute for the quick record | Time a contributor from the early question to confirmation, excluding the optional story |
| Traceability | Every displayed path, match and interview tip has a visible source or stated uncertainty | Inspect the source from each demo card |
| Trust | Zero private contributions disclosed; zero interview-only records counted as hires | Run T08, T10, T12, T15 |
| Practical value | Student can name one relevant role, one supporting project and one thing to practice | Ask a test user to explain the recommendation in their own words |

---

## 9. Expected build edge cases and best solutions (normative)

| ID | Case | Required solution |
|---|---|---|
| PLAN-E1 | 42 Intra credentials or callback domain unresolved at hour 0 | Switch to GitHub-first registration with Intra linking pending. Use labeled fixtures. Record the integration as incomplete. Do not block the team (T01). |
| PLAN-E2 | Offer access or 42 agreement unresolved before the demo | Use the employer-approved Moroccan catalogue or labeled fictional offers. State which sources are live. Keep policy records for every fixture source (SRC-16, SRC-17). |
| PLAN-E3 | Inference website fails, rate-limits or times out during the demo | Use deterministic screens for the path, shortlist and company pages. Show the retry state. Keep a recorded backup walkthrough (ARCH-76). |
| PLAN-E4 | Schedule slips behind the 48-hour plan | Switch to the 24-hour table. Drop Nice-to-have items, animations and broad coverage first. Never drop consent, suppression or approval controls (PLAN-02). |
| PLAN-E5 | Two owners need the same shape changed near integration | Stop, update [contracts](contracts.md), Zod schema and both fixtures together, then re-run contract and affected acceptance tests (PLAN-05). |
| PLAN-E6 | A reviewer is unavailable during rehearsal or demo | Prepare a separate reviewer test account in advance. If publishing cannot be reviewed live, demonstrate with previously approved fictional stories and private drafts (PLAN-08). |
| PLAN-E7 | Scope pressure to add an extra source, CV generation or alerts | Refuse within the 48-hour window under PLAN-01. Record the idea in the Nice-to-have list. |
| PLAN-E8 | Fixtures or demo records get mixed with real data | Use separate datasets and `isDemo` flags. The reset script MUST delete only synthetic records. A test asserts isolation (T16). |
| PLAN-E9 | A secret or token is committed or printed | Treat as a release blocker: remove the path, rotate the credential, add a redaction test, run gitleaks in CI (PLAN-15). |
| PLAN-E10 | Migrations fail on a clean database | Fix before merge. Migrations MUST run from scratch in CI/local stack (PLAN-18). |
| PLAN-E11 | Local self-hosted stack cannot start | Block the freeze until it runs from a clean checkout, or record it as an explicit gap in the final report with the affected requirement (PLAN-13, ARCH-04). |
| PLAN-E12 | Coding agent proposes a change that violates a boundary or adds a non-OSI dependency | Reject the change. Import-boundary and license checks must fail it; the reviewer cites the violated `ARCH`, `SRC`, `UX`, `CON` or `PLAN` ID (PLAN-09, PLAN-14). |
| PLAN-E13 | Acceptance test fails close to freeze | Disable the affected flow or mark the Must-have as an incomplete gap with a visible label. Do not weaken the test or hide the failure. |
| PLAN-E14 | Demo machine loses network | Use the recorded backup walkthrough and local self-hosted stack with fixtures. Never present offline fixtures as live data. |

---

## 10. Decisions to resolve during setup (informative)

- Event length and team availability.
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
