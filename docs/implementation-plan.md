# GetHired implementation plan

[Product overview](../README.md) · [UI and UX](ui-ux.md) · [Job sourcing](job-sourcing.md) · [Architecture](architecture.md)

> **Updated 22 Dec 2026:** we are three people. Assignments and schedule now live in [TASKS.md](../TASKS.md). Feature order, acceptance scenarios and the demonstration below still apply.

Working assumption — four teammates and 48 elapsed hours. Confirm event rules and team availability before using the schedule. This plan replaces the earlier CV-first and autonomous-job-hunt priorities with the current product scope. Checkboxes describe pending work.

**Feature order**

| Priority | Scope | Why |
|---|---|---|
| Must have | Registration, Intra and GitHub linking, editable evidence | Establish the student's actual work |
| Must have | Optional early experience entry, canonical companies and fields | Build useful community knowledge from the first session |
| Must have | Career suggestions and editable preferences | Give the search a direction |
| Must have | Approved offer source, geography/access filters and explainable ranking | Produce a relevant shortlist without unsupported sourcing claims |
| Must have | Company pages, story review, publication and withdrawal | Turn firsthand experience into useful preparation |
| Must have | Contextual agent and one sourced practice suggestion | Connect the product's capabilities in a single request |
| Nice to have, first | Conversational story interview | Deepen contributions once the form and review path work |
| Nice to have, later | Scheduled discovery, notifications, additional feeds | Valuable when fresh permitted data is consistently available |
| Nice to have, later | CV/PDF, saved roles, comparisons and application tracker | Support applications after the core recommendation works |
| Nice to have, later | Mock interviews, quests, Bac+5 aggregates, alumni Q&A | Require more content, evidence or operating capacity |
| Dropped | Automatic submission, acceptance predictions, company star rankings | Outside the student's evidence-based discovery journey |
| Dropped | Mandatory reviews, credits, unauthorized scraping and confidential assessment banks | Undermine access, data quality or contributor control |

**Team assignments**

| Owner | Work | Early handoff |
|---|---|---|
| A · Identity and profile | Sessions, provider links, imports, contribution review | One student profile with real source statuses |
| B · Community | Companies, experience form, grouped counts, stories, moderation | Private save and an approved-only company view |
| C · Agent and matching | Source adapters, policy checks, scoring, tool contracts | Deterministic shortlist and one streaming tool result |
| D · Interface and integration | Navigation, panels, chat, deployment and rehearsal | Deployed shell with fixture-backed screens |

Split work only after agreeing on shared types for Evidence, CareerPath, Company, Experience, PublicStory, SourcePolicy, Job and Match. Use stable IDs across the demo. Integrate at each checkpoint and maintain a working deployment.

**Hours 0–3 — Resolve access and freeze the demo**

- [ ] A tests GitHub registration and 42 linking, confirms actual project fields and records callback requirements.
- [ ] C tests the authorized offers route and documents audience, retention and permitted uses. Select an employer-approved catalogue if Intra offer access is unresolved.
- [ ] B prepares company aliases, role fields and consent states.
- [ ] D deploys the shell, configures two test accounts and isolates fictional records from live sources.
- [ ] Agree on one student, two close job matches and one company with insufficient shared history.

Exit condition — the team knows which integrations are live and which need fixtures. No one waits for a broad scraper or paid data purchase to begin.

**Hours 3–9 — Ship the first working flow**

- [ ] A imports a selected project and keeps each provider's status independent.
- [ ] B builds the early experience prompt, skip route and private record save.
- [ ] C imports a small offer catalogue with provenance, visibility, country and expiry. Return one shortlist through an agent tool.
- [ ] D renders profile and job results from typed data. Add selected-object context to chat requests.

Exit condition — a student can register, skip experience collection and see a real tool result. A second account cannot access their private profile.

**Hours 9–17 — Make recommendations personal**

- [ ] A adds contribution confirmation, source inspection and manual correction.
- [ ] C implements a small career catalogue, hard filters, weighted matching and same-field company ties.
- [ ] B calculates distinct consenting placement contributors and suppressed summaries. Interview-only and unstarted-offer records never count as employment.
- [ ] D connects path selection, preferences, scope tabs, shortlist and role details.

Exit condition — removing HTTP evidence changes the comparison. External worldwide jobs are rejected while eligible worldwide Intra offers follow the source's audience rules.

**Hours 17–25 — Complete company experiences**

- [ ] B adds story preview, submission, reviewer approval, reporting, revisions, withdrawal and separate aggregate consent.
- [ ] C wires company retrieval and practice suggestions with source references.
- [ ] A checks private data access and reconnection behavior.
- [ ] D preserves shortlist position when opening a company and refreshes relevant data after publication.

Exit condition — an approved interview story improves preparation without changing employer requirements or placement counts. A placement contribution can separately affect a close ranking tie.

**Hours 25–34 — Verify the MVP**

- [ ] Run the acceptance scenarios below on the deployed build.
- [ ] Test no stories, no offers, unknown geography, expired jobs, provider failure and an unavailable model.
- [ ] Inspect a narrow screen and keyboard navigation. Keep forms usable with chat closed.
- [ ] Have one newcomer and one contributor complete their journeys. Fix unclear decisions and unsupported wording.

Exit condition — every Must have either works or is explicitly recorded as incomplete. An incomplete integration remains visibly labeled in the demo.

**Hours 34–40 — Add one improvement**

- [ ] If the core is stable, add the conversational story interview using the same private draft and approval actions.
- [ ] Ask only for missing fields. Preserve the contributor's meaning and validate quoted text against their answers.
- [ ] Otherwise use this time to resolve the weakest existing flow.
- [ ] Save a stable deployment and record a backup walkthrough.

**Hours 40–48 — Freeze and present**

- [ ] Stop feature additions and reset only synthetic test records.
- [ ] Recheck listings, source labels and the application's real integration status.
- [ ] Rehearse with a presenter, a contributor account and a reviewer.
- [ ] Prepare the deployment URL, repository and event submission materials.

**Acceptance scenarios**

| Scenario | Pass condition |
|---|---|
| Account linking and reconnection | One account retains two provider identities, with no silent merge or duplicate evidence |
| Optional contribution | No experience, skip and private save all lead to career guidance without public disclosure |
| Evidence correction | A teammate's work never supports the student's match after it is removed |
| Career choice | The student can override a suggested path and see the new shortlist |
| Geographic boundary | Worldwide Intra access respects entitlement. External non-Morocco and unknown-country records stay out |
| Source policy | A search-only record cannot enter the stored catalogue or reach a model without permission |
| Ranking | An 82.9 fit may lead an 84.0 fit in the same band using visible history. A 78.0 fit stays below both |
| Placement data | Interview, rejected, unanswered and unstarted-offer records never count as started work. Duplicates count once |
| Story control | Only approved text is visible. Withdrawal removes it and dependent advice |
| Aggregate consent | Revocation updates counts and removes any related ranking advantage |
| Contextual chat | “Prepare me for this role” opens the selected company and cites a relevant source |
| Restricted content | Another user cannot fetch private evidence, drafts or unauthorized Intra records by ID |
| Resilience | Model failure leaves ordinary search, contribution editing and withdrawal working |

**Three-minute demonstration**

Start with connected sources and confirm one personal contribution. Choose backend and open two close matches. In a second account, contribute a fictional started internship that brings Atlas Labs to three distinct consenting contributors. Refresh the shortlist and explain the tie-break while keeping the base scores unchanged. Read an approved interview account, ask the agent for a SQL practice question and follow the source link. End with the external application action and the invitation to contribute later.

Clearly label synthetic data and any simulated connection. Do not claim a real hire or a live source that has not been tested.

**If only 24 hours are available**

| Hours | Deliverable |
|---|---|
| 0–3 | Provider checks, deployed shell, shared schemas and isolated fixtures |
| 3–8 | Profile import, early experience prompt, private save and skip |
| 8–14 | Three path definitions, one permitted shortlist and a company view |
| 14–19 | Contextual agent, reviewed story, sourced practice tip and withdrawal |
| 19–24 | Access and geography checks, fixes and rehearsal |

Drop all Nice to have features, custom animations and broad source coverage first. If publication controls are unfinished, show reviewed fictional stories with private drafts and mark publishing incomplete.

**Decisions to resolve during setup**

The event length and team capacity, 42 OAuth scope and offer agreement, first real Moroccan supply, model access, and actual deployment credentials remain unconfirmed. The prototype uses configurable fit weights, five-point bands and a three-person aggregate threshold. Treat those as choices to evaluate, not validated hiring rules.
