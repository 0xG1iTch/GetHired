# GetHired

> A career agent for 1337 students. Decide which internship is worth your time, what your work proves and what to do next.

**Try it:** [gethired-psi.vercel.app](https://gethired-psi.vercel.app). You sign in with GitHub.
**Built by** [@shank187](https://github.com/shank187) and [@0xG1iTch](https://github.com/0xG1iTch) for a hackathon, submission on 24 December 2026.

A student who wrote an HTTP server can still spend hours applying to roles that require a degree they do not hold. GetHired starts with their own contributions, quotes the employer’s wording and brings in what 1337 students have shared about that company.

The signed-in home opens a career briefing. GetHired checks current matches, interviews and follow-ups before the student types. The conversation travels with them into role details. Applications, follow-ups and skill goals survive a reload.

Students can resume a draft and approve a mission. A degree in a listing never hides a role or lowers its score: the role page quotes it, so the student can ask the employer. An automatic check reads employers' own job boards and adds the clear offers. The briefing itself is rebuilt on entry or refresh.

[Walk through the mission](docs/agent-workflows.md) · [See what changes in the build](docs/implementation-plan.md)

- **Profile:** choose GitHub repositories, connect 42, and confirm the skills you used yourself.
- **Live offers:** real internships and jobs in Morocco, ranked for you. The list shows which of your projects support each role and what is missing.
- **Add an offer:** paste an offer you found elsewhere, and the AI fills in the form for you to check. It stays private, or a reviewer checks it and every student sees it.
- **Companies:** what real employers in Morocco do, where they recruit and what they have open. Also how many 1337 students worked there, shown only from 3 people who agreed, and stories reviewed before anyone reads them.
- **Preparation:** one practice task per role, written by AI from the listing and those stories, with its sources.
- **Career agent:** answers questions about the same list. It can read, but it can't apply, publish or change anything.

## What is real and what is a demo

Sign-in, the 42 and GitHub connections, ranking, counting, stories and the AI are real. The offers in **Live offers** are real: an [automatic check](docs/job-sourcing.md#41-automatic-check-normative) reads employers' own job boards, and students can add more, each checked by a reviewer. One can still close without us knowing. Company facts come from the companies' own sites. We have no partnership with any of them, and their logos belong to them. **Everything with a "Demo" mark is fictional**, including the example companies, students, stories and questions,, and so are Atlas Labs, Cedar Tech and North Stack. The app labels them and never mixes them with live offers. Real companies show no numbers until students share.

## How it works

```mermaid
flowchart LR
    S[Student] --> W[Next.js app on Vercel]
    W --> V[Services: ranking, counting, consent]
    W --> A[Read-only assistant]
    A --> V
    V --> D[(Supabase Postgres with row level security)]
    A --> M[AI model]
    V -->|one practice task or skill suggestions| M
    W -->|chosen projects only| P[GitHub and 42]
```

- **Ranking is code, not AI.** The same profile always gives the same order, and community history only breaks near ties. A fit score is not a chance of being hired.
- **The assistant uses the same services as the pages.** It has nine read-only tools.
- **The database enforces privacy.** Row level security keeps students apart, and small groups are hidden there too.
- **The app works without AI.** If the model is down or a daily limit is reached, guided steps answer the common questions instead.

More detail: [system design](docs/system-design.md), [demo script](docs/demo.md), [tasks and scope](TASKS.md).

## Run it

You need Docker and Node 24.

```bash
make         # packages, local database and app, with live reload
make check   # lint, types and tests
make stop    # stops everything, your data stays
```

It starts without any keys. GitHub sign-in, 42 and the AI each need the values described in [.env.example](.env.example).

The rest of this file is the product specification.

---

## 1. Product summary (informative)

GetHired is an agentic career platform for 1337 students and alumni. It helps students understand which career paths fit their work, find relevant internships and junior jobs, and prepare using firsthand experiences from other 1337 applicants and employees.

The product joins three distinct sources of information.

| Source | What it can tell a student | Limit |
|---|---|---|
| 42 Intra, selected GitHub projects and the student's corrections | What the student studied, what they personally built and which roles use that work | A team repository alone cannot establish individual ownership. |
| Firsthand 1337 experiences | Where people report working, in which fields, how they applied and what they encountered | One account cannot establish a company-wide policy or guarantee a repeat process. |
| Dated job and internship listings | Which roles are advertised, what the employer asks for and where to apply | A company can have 1337 alumni and no current openings. |

A student who built a shell, an HTTP server or a containerized application can still ask: which internship should I apply for, and which part of my work proves I can do it? Company knowledge is also scattered across private conversations. GetHired makes that knowledge available through voluntary contributions.

The first release proves one thing: the combination of confirmed student work and community knowledge improves a real choice. Success means a student can name a relevant role, explain why it fits, and identify one thing to prepare.

### Who GetHired serves (informative)

| Student | What they need |
|---|---|
| Looking for a first internship | Career guidance, relevant offers and help explaining projects |
| Working or previously employed | A way to share company, field and experience, and explore a next role |
| Applied or interviewed without joining | A way to share interview stages, assessment themes and advice |

These are journeys within one account. Sharing is optional. Students with no experience get the same access to discovery.

### First-release scope (informative)

- **Job pools.** Two pools: 42 Network offers available to the student, and external offers located in Morocco. The first build can start with a small, permitted Moroccan catalogue. Scaling to more sources is a design constraint, not an MVP requirement. See [job sourcing](docs/job-sourcing.md).
- **Career roadmap.** 23 roles on one map, from backend, systems and DevOps to data, AI and security. Each has a score, the projects behind it, and the roles close to it. One next skill comes with its reason, where to learn it, an exercise and something to build. Each role also says how to get in: what students were asked, who to talk to and which companies hire.
- **Agent.** The target home brings together the current mission, an actionable briefing and a conversation. Students can still work directly on any page.

### Student journey (target)

1. Sign in with GitHub, connect Intra and select projects. Optionally record prior work or interviews privately, or skip.
2. Confirm individual contributions. Compare every role with a score, its proof and the next skill. Choose a different path freely.
3. Review the mission, for example “Find a backend internship in Rabat starting in February.” Confirm preferences.
4. See a recommendation and its reasons. A study condition is quoted on the role page, with a question to ask the employer. Past placements can inform a close choice but never waive a requirement.
5. Compare roles or prepare using a project example and a sourced exercise. Apply externally and record the stage and follow-up date.
6. Return to an interview exercise, a due follow-up or another suitable role. Update a skill or change direction and see the effect. When work starts, choose independently whether to share a placement or a story.

---

## 2. Normative product rules

The keywords **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT** and **MAY** are used as defined in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and clarified by [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174). See section 4 for the full convention.

| ID | Rule |
|---|---|
| PROD-01 | Contribution MUST be optional. "No experience yet", "skip" and "keep private" MUST all lead to the same guidance and discovery screens. |
| PROD-02 | Records MUST be private by default. Permission to join anonymous totals and permission to publish a story MUST be separate choices. |
| PROD-03 | Only a confirmed started job or internship counts as a placement. Interviews, rejections, unanswered applications and unstarted offers MUST NOT increase a placement count. |
| PROD-04 | Placements MUST count distinct consenting accounts once per company and field. Groups below three contributors MUST be suppressed, including inside agent tool results and ranking. The overall count MUST be computed separately and MUST NOT be derived by summing fields. |
| PROD-05 | Missing data MUST be treated neutrally. Show "Limited shared history", never a negative label. |
| PROD-06 | Every path suggestion, match and preparation tip MUST show a visible source or a stated uncertainty. The app MUST NOT fabricate a source. |
| PROD-07 | The agent MUST NOT link accounts, change profiles, publish, withdraw, delete or apply to jobs. Only explicit authenticated user actions MAY do these. |
| PROD-08 | Employer requirements and applicant reports MUST stay visually and semantically separate. A past hire MUST NOT waive a stated eligibility requirement. |
| PROD-09 | A fit score MUST NOT be presented as a hiring probability. Access MUST NOT require contribution, credits or payment. |
| PROD-10 | Every stored offer MUST carry a source ID and MUST pass the source policy contract before reaching a student, the agent, the shared catalogue or an external model. |
| PROD-11 | GetHired MUST NOT provide universal company ratings, predicted acceptance odds, automated applications or confidential assessment banks. |
| PROD-12 | Demo and fixture data MUST be visibly labeled and isolated from real statistics. |
| PROD-13 | The signed-in home MUST offer a next action grounded in current, authorized data before any prompt. Refresh MUST preserve student decisions. |
| PROD-14 | Education wording, technical fit and shared history MUST remain separate. A study condition MUST be quoted on the role page and MUST NOT hide a role, move it or lower its score (24 December 2026). Qualifications MUST NOT be inferred from attendance at 1337. |

The canonical requirement lists are in the numbered requirement tables of each document: `ARCH-nn` in [architecture](docs/architecture.md), `CON-nn` in [contracts](docs/contracts.md), `SRC-nn` in [job sourcing](docs/job-sourcing.md), `UX-nn` in [UI and UX](docs/ui-ux.md), `PLAN-nn` in the [implementation plan](docs/implementation-plan.md).

---

## 3. Project documents

| Document | Purpose | Normative content |
|---|---|---|
| [Tasks and roadmap](TASKS.md) | Who does what, scope for the hackathon, checkpoints, when a task is finished | Wins until the submission |
| [System design](docs/system-design.md) | Short version of what we build and why | Decisions |
| [Team map](docs/team-map.html) | The same plan as a picture, open it in a browser | None |
| [Contracts](docs/contracts.md) | Shared Zod schemas, service calls, agent tool contracts, actions, events, component props, fixtures for parallel work | `CON-nn`, edge cases `CON-E1...` |
| [Architecture](docs/architecture.md) | Stack, service boundaries, agent constraints, data model, counting, story lifecycle, security, scaling, open-source tools | `ARCH-nn`, edge cases `ARCH-E1...` |
| [Job sourcing](docs/job-sourcing.md) | Geographic pools, source policy contract, connector lifecycle, normalization, deduplication, tools | `SRC-nn`, edge cases `SRC-E1...` |
| [UI and UX](docs/ui-ux.md) | Screens, navigation, contribution states, agent interaction, accessibility, tooling | `UX-nn`, edge cases `UX-E1...` |
| [Implementation plan](docs/implementation-plan.md) | Priorities, ownership, 48-hour schedule, acceptance tests, demo, release blockers, repo tooling | `PLAN-nn`, tests `T01...` |
| [AGENTS.md](AGENTS.md) | Rules for coding agents and contributors, and a summary of runtime agent constraints | Hard rules, checks, definition of done |

`GetHired-PRD.md` in the repository root is the earlier draft. These documents replace it. If this file and a document conflict, the document's normative statement wins, and the conflict MUST be fixed in the same change.

---

## 4. Reading conventions (normative)

### 4.1 Normative keywords

- **Normative** text states requirements. Implementation and process MUST follow it.
- **Informative** text gives context, rationale or examples. It does not add requirements.
- Keywords appear in **bold uppercase**: **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY**, **OPTIONAL**. Their meaning follows [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) as clarified by [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174).
- Lowercase words such as "must" in prose are informative unless the sentence carries a bold keyword.
- A **MUST** rule is a release blocker when violated. A documented gap is acceptable only for a Must-have feature that cannot be completed; it MUST be labeled in the demo and in the final report.

### 4.2 Requirement IDs, edge cases and tests

| Form | Meaning | Where |
|---|---|---|
| `PROD-nn` | Product rule | This file, section 2 |
| `ARCH-nn` | Architecture, data, agent, security requirement | [architecture](docs/architecture.md) |
| `CON-nn` | Shared schema, service, tool, event or component contract | [contracts](docs/contracts.md) |
| `SRC-nn` | Sourcing and source policy requirement | [job sourcing](docs/job-sourcing.md) |
| `UX-nn` | Interface and interaction requirement | [UI and UX](docs/ui-ux.md) |
| `PLAN-nn` | Build, process and release requirement | [implementation plan](docs/implementation-plan.md) |
| `<PREFIX>-E#` | Expected edge case and required solution | Edge-case section of each document |
| `Tnn` | Acceptance test on the deployed build | [implementation plan](docs/implementation-plan.md) |
| `A`, `B`, `C`, `D` | Team owner | [implementation plan](docs/implementation-plan.md) |

### 4.3 Configurable build assumptions

These values are initial choices, not validated hiring rules. They MUST be configurable in one place and MUST be covered by tests.

| Setting | Initial value | Changed by |
|---|---|---|
| Fit weights | Career path 30, required skills 35, project evidence 25, soft preferences 10 | Config + matching tests |
| Highest score shown | 95 of 100, for offers and roles | Config + matching tests |
| Role score | Core skills 60, tasks 20, wider skills 15 | Config + role tests |
| Company tie band | Five points (for example 80.0–84.99) | Config + matching tests |
| Aggregate display threshold | Three distinct contributors | Config + counting tests |
| Placement window | Last three calendar years, including the current year | Config + counting tests |
| Agent tool loop limit | Eight model steps | Config |
| Agent execution timeout | Fixed per-run timeout | Config |
| Contribution target time | Under one minute for a quick record | Rehearsal measurement |

### 4.4 Reporting gaps

When a requirement cannot be met in the hackathon window, the team MUST record: the requirement ID, what is missing, the visible label shown to users, and the fallback in use. A fixture, a stub or a simulated connection MUST NOT be described as a live integration.

---

## 5. References

| Reference | Use in this project |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords in all documents |
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) | Timestamp format for stored dates |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | URI syntax for source and evidence links |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Application security baseline |
| [AI SDK OpenAI-compatible providers](https://ai-sdk.dev/providers/openai-compatible-providers) | OpenAI-style inference endpoints used by the agent |
| [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) | Prompt injection and excessive agency threats for the agent |

Document-specific standards and tools are listed in each document.
