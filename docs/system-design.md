# GetHired system design

[Product overview](../README.md) · [Tasks and roadmap](../TASKS.md) · [Architecture proposal](architecture.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md)

The version we build: two people, submission Thu 24 Dec 2026, 14:00. It narrows `architecture.md` and `contracts.md` (full specification by Abderrahmane); where they differ, this file wins until the submission.
Shapes and function signatures live in code, in [`lib/contracts.ts`](../lib/contracts.ts), and are not repeated here.

## What it must do

One student goes from "here are my projects" to "here is a role, why it fits, and what to practise", and one contributor's experience visibly improves that answer for the next student.

Size: a demo with tens of users, dozens of jobs, a few dozen stories. So one Next.js app and one Postgres. No queue, cache, vector database or separate backend yet; "From demo to startup" says when each would earn its place.

What matters most, in order: private data stays private, results are explainable, the app still works when the model or 42 is down.

## Mission and briefing design for the next release

The workspace reads existing services in an authenticated request. The [workflow](agent-workflows.md) defines priority.

```mermaid
flowchart TD
    H[Open home or refresh] --> V[Verify viewer and scope]
    V --> C[Read career and preferences]
    C --> E[Check access]
    E --> R[Rank eligible roles and read permitted history]
    R --> B[Choose next action and render cards]
    B --> Q[Ask a follow-up or investigate]
    Q --> T[Read tools and guided flows]
    T --> B
    B --> U[Student reviews and confirms a change]
    U --> W[Authenticated action validates and saves]
    W --> H
```

- **Mission state.** Reuse `profiles.active_path_id` and preference fields. Keep `career_goals` for the learning target and `career_decisions` for role stages. A saved path alone does not prove mission approval. Propose a private confirmation timestamp with owner-only policies. Existing accounts review prefilled choices once. Save the approved values together. Changes outside that form invalidate approval until reviewed. Never infer a degree from 1337 attendance.
- **Read model.** Extend `readCareer` and `careerSummary` in `services/career.ts` to select one primary action, its reason, source references, and ordered matching IDs. Reuse the matches already loaded there. Keep application history and study conditions out of model prompts. No second scoring formula or mandatory inference on page load.
- **Freshness.** Rebuild on entry, manual refresh and successful actions. Distinguish the time of calculation from each listing’s last source check. Unseen means no recorded decision. Only claim “since your last visit” after implementing a per-viewer baseline with comparable scope and mission. Never report hidden records or suppressed totals.
- **Interaction.** Keep `/api/chat` read-only and use `/api/career` or existing authenticated actions for student decisions. Give the agent the ordered IDs actually displayed, then recheck access. Use server-rendered cards even when model use is prohibited. Recheck stories on every new read. Never persist copied story excerpts in a briefing.
- **Later monitoring.** A scheduled worker can react to permitted catalogue changes for active missions. Deduplicate by viewer, mission revision and listing revision. Store references, recheck access on display and stop on pause. Notifications require opt-in. A page refresh alone is never described as background monitoring.

### Study conditions and experience

Decided on 24 December 2026, after students told us "Bac+5" lines stop them from even trying.

**A degree or a study year** never hides an offer, never moves it and never lowers its score. The role page quotes the sentence word for word, with a question the student can send to the employer.

**Years of experience** do count, because the student can't change them by learning a skill. We add up the student's own started work: half a year for an internship, at least one year for a job. When the listing asks for more, the score stops at a ceiling, and the page says why:

| Missing | The score stops at |
|---|---|
| Nothing, or the listing asks for none | 95, like every offer |
| Up to 1 year | 80 |
| Up to 2 years | 60 |
| More | 40 |

The total is worked out on the server from the student's private experiences, and is never sent to the AI. Prior hiring at a company never overrides a condition.

### Offers, events and companies stay current

```mermaid
flowchart LR
    T[Timer, 4 times a day] --> C[Automatic check]
    B[Employers' public job boards] --> C
    C -->|clear| L[Live offers]
    C -->|not sure| R[Review page]
    S[Student adds an offer, event or company] --> R
    M[Reviewer's assistant, admin MCP] --> L
    R --> L
    L --> F[Company page: what it asks for lately]
    L --> P[Career paths: what employers ask for now]
    X[Student stories and form answers] --> F
```

- The rules are in [job sourcing](job-sourcing.md): the [automatic check](job-sourcing.md#41-automatic-check-normative), [events](job-sourcing.md#42-events-normative) and [company facts](job-sourcing.md#43-company-facts-normative).
- **No fixed profile for a company.** What a company looks for is counted from its offers seen in the last 30 days, closed ones included, so consulting firms and agencies show what they hire for now. Career paths use the same count over every offer.
- **Duplicates** are caught by link, then by company, title, city and date, before anything is saved: `lib/duplicates.ts`.
- **A reviewer can work from an assistant:** [admin MCP](admin-mcp.md).

## Architecture

**Style: a modular monolith.** One deployable app with strict internal modules, one Postgres. Two people and one product don't need network calls between services; they need boundaries that stay clean, so a module can be split out later without a rewrite.

```mermaid
flowchart TB
  U([Student or reviewer]) -->|HTTPS| WEB
  subgraph APP["App container: Next.js on Node 24, stateless"]
    WEB[Screens and server actions]
    CHAT["/api/chat"] --> AG[Agent, read-only tools]
    WEB --> SV
    AG --> SV
    subgraph SV["services/: the only place with business rules"]
      ID[identity]
      EV[evidence]
      MA[matching]
      CO[community]
    end
    SV --> SRC[sources/: one adapter per provider]
  end
  U -->|chat stream| CHAT
  SV -->|as the signed-in user| DB[("Postgres: access rules on every table")]
  WEB --> AUTH[Supabase Auth]
  SRC --> EXT[42 API, GitHub API, job catalogue]
  AG --> LLM[Model behind an OpenAI-compatible endpoint]
  EV --> LLM
  CO --> LLM
```

| Module | Owns | May call | Owner |
|---|---|---|---|
| `identity` | accounts, connections, projects | sources | Mohamed |
| `evidence` | skill claims and their confirmation | identity, model | Mohamed |
| `matching` | paths, filters, fit, order | evidence, community (counts only), sources (jobs) | Aymane (paths and jobs: Mohamed) |
| `community` | companies, experiences, counts, stories, practice | matching (explain only), model | Aymane |
| `agent` | conversation and tool choice | services only, never the database | Mohamed |

`matching` and `community` need each other, so each calls only the functions named in `lib/contracts.ts` and never reads the other's tables.

### Where trust changes

| Boundary | What could go wrong | Defence |
|---|---|---|
| Browser to app | Someone asks for another student's record by ID | User comes from the session; service check, then database access rule |
| Text to model | A story or job contains instructions to the AI | Read-only tools, text passed as data, output checked by code |
| App to provider | 42, GitHub or the model is slow or down | Timeout, state shown per provider, the rest keeps working |
| Private record to public total | A small number identifies a person | Nothing below 3 leaves the `community` service |

### How it runs

One image is built once and gets its settings when it starts, so what was tested is what runs.

| | Local | Demo | A real launch |
|---|---|---|---|
| App | `make`, or the image with `make docker` | Vercel | The same image on any container host, two or more copies |
| Database and sign-in | Supabase in Docker, started by `make` | Hosted Supabase | Hosted Supabase, or self-hosted from the same migrations |
| Settings | `make` writes the database ones; your own go in `.env.local` | Vercel variables | Secret manager |
| Job imports | Script run by hand | Script run by hand | Scheduled worker from the same code |

- The image runs as a normal user, with a read-only disk and no secrets inside.
- All server settings are read through `lib/env.ts`, which validates them with Zod. Do not read `process.env` elsewhere. Blank values count as unset; model (`MODEL_*`) and 42 (`FORTYTWO_*`) values must be set as a complete group. Errors name keys only, never values.
- `/api/health` only says the process is alive. It ignores the database and the model on purpose: an outage there must not restart healthy copies.
- The browser never talks to Supabase or the model. All access goes through the server.
- Database changes ship as migrations that still work with the previous app version, so going back is safe.
- `make` picks free ports by itself (`scripts/ports.mjs`). Local sign-in accepts any local port. The exception is 42: its callback address is fixed, so linking 42 locally needs the port registered there.
- `make docker` reaches the local database at `host.docker.internal`, an address the browser can't open. Test GitHub sign-in with `make`.

### Delivery pipeline

`.github/workflows/pipeline.yml` runs on every pull request and on `main`.

```mermaid
flowchart LR
  PR[Pull request or main] --> C[Lint, types, tests, known vulnerabilities]
  PR --> S[Secret scan]
  PR --> D[Migrations on an empty database, access rules on every table]
  PR --> I[Build and start the container]
  C & S & D & I --> P{Which?}
  P -->|pull request| V[Preview link for the reviewer]
  P -->|main| M[Migrate database] --> N[Deploy, no users yet] --> H[Health check] --> G[Send users to it]
```

- A version that fails its health check never reaches users; the previous one stays live.
- Migrations run first, so each must work with the version already live: add first, remove in a later release.
- Going back: `vercel promote <previous deployment>`. Migrations are fixed forward, never undone by hand.
- Actions are pinned to exact commits, and the workflow can only read the repository.

**Live:** https://gethired-psi.vercel.app, project `gethired` in the Vercel team `gethired-1337` (Pro trial, ends 5 January 2027). Until the hosted database exists (S2), a release skips the migration step only while there are no migration files; otherwise it stops.

**To switch deploying on:** add the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` and `SUPABASE_PROJECT_REF`, then the variable `DEPLOY_ENABLED` = `true`. Don't also connect the repository inside Vercel, or everything deploys twice.

### Quality targets

Targets to test in T1, not results we have measured.

| Quality | Target | How we check |
|---|---|---|
| Privacy | A second account gets nothing private, by any path | T12, A8 |
| Correct ranking | Same input, same order; the agreed example always holds | Automatic test in CI |
| Works without AI | Browse, rank, edit, contribute and withdraw with the model key removed | T13 |
| Speed | Shortlist under 1 second on the demo data; first chat text under 3 seconds | Timed on the deployed app |
| Cost | At most 8 model steps and 45 seconds per question | Limit in code |
| Change | New job source without touching ranking or agent | One adapter and one permission record |

The one structural rule: **screens and agent tools call the same functions in `services/`**. A tool wrapper only validates arguments and calls a service. The agent has no write tools; when a change is needed it returns a proposal card, and the student's click runs the server action.

## Decisions

| Decision | Why | Cost, and when to revisit |
|---|---|---|
| Modular monolith, not microservices | One team, one release, one transaction for consent and withdrawal | Everything scales together. Split when one module needs its own scale or team; job imports would go first |
| One container image, settings read at start | Not tied to Vercel; the tested image is the one that runs | No public build-time variables, so browser data goes through the server |
| Access rules in Postgres as well as in services | One forgotten check doesn't expose private data | Each table needs a policy and a two-account test |
| Changes apply directly in the database, no event queue | Withdrawal and consent take effect at once, nothing to keep in step | Add an outbox when a slow job or a second service must react |
| Sign in with GitHub through Supabase Auth | Built-in provider, fastest route to a session | 42-only sign-in waits until after the hackathon |
| Link 42 with our own OAuth route, not a Supabase custom provider | 42 publishes no OIDC discovery (checked 22 Dec) and Supabase documents no user-field mapping for custom OAuth2. Our own route is small and predictable | We own the `state` check and the token exchange |
| Import 42 projects inside the callback, then discard the token | No provider tokens stored, so none to leak | Refreshing means reconnecting |
| Accounts link only by an explicit click | Supabase auto-links sign-ins that share a verified email. With GitHub as the only sign-in, that never triggers | Recheck before adding a second sign-in provider |
| Matching is plain TypeScript, no model | Same input, same order; testable; works with the model down | Hand-written skill list |
| Student stories are searched by meaning (pgvector, `services/story-search.ts`): the closest approved stories are found first, then the agent answers from them and lists them | Stories are the only free text: "joins", "SQL questions" and a question in French mean the same thing. One extension in the database we already have, no second service | Stories written in the same words gain little. Needs an index past about ten thousand stories |
| Skills come from one fixed list (`fixtures/paths.json`) | Jobs, evidence and paths compare by exact slug, so no embeddings | New skills are added by hand |
| The model is reached through an OpenAI-compatible endpoint (`@ai-sdk/openai-compatible`); base URL, model and key are server environment variables | Changing provider is configuration only (Abderrahmane, ARCH-05) | The model must support tool calling and structured output; S3 checks both |
| Chat history lives in the browser session only | Withdrawn stories cannot survive in saved chats, and it removes two tables | No history after a reload |
| Jobs come from a JSON catalogue first, 42 offers second | We don't know yet whether our 42 app may read offers | Task S3 decides by checkpoint 0 |

## Data model

| Table | Holds | Who can read (RLS) | Who writes |
|---|---|---|---|
| `profiles` | active path, preferences | owner | owner |
| `reviewers` | user IDs allowed to review | own row only | by hand in the dashboard |
| `provider_identities` | provider, provider user ID, login, status. Unique on (provider, provider user ID) | owner | server |
| `projects` | imported or manual projects | owner | server |
| `evidence` | skill, claim, source, status | owner | owner |
| `companies`, `company_aliases` | canonical companies, and new ones a student named (`reviewed = false`) | reviewed: any signed-in user; unreviewed: only students with their own experience there | server |
| `experiences` | private record, `aggregate_consent` | owner | owner |
| `stories` | author, the experience it tells, raw draft. Deleting the experience deletes the story | owner | owner |
| `story_versions` | redacted text, status, revision | owner; reviewers once submitted; everyone signed in when approved | server |
| `story_reports` | reason, reporter | reviewers | any signed-in user, own row |
| `sources`, `jobs` | policy and listings | Morocco: any signed-in user. 42: only with a linked 42 account | server |

- `story_versions` never contains the author. The link to the author is in `stories`, which only the owner can read.
- Sending, approving, reporting and withdrawing a story are database functions, each in one transaction. Approving publishes one exact version, never the reviewer's own story and never a company that is still unreviewed. Withdrawing sets every version to `withdrawn`.
- Default to the signed-in user's Supabase client, so RLS applies. The secret-key client lives in `lib/supabase/admin.ts` (server only) and is used for provider import, job import and new unreviewed companies. Placement counts use the signed-in client and a database function that returns only groups of 3 or more. Each use checks access itself.
- Update policies need both `USING` and `WITH CHECK`.

## Matching

1. **Filter out:** no access to the source, outside the geography rule, expired, wrong engagement type.
2. **Score each part from 0 to 1.** An empty part is left out and the weights are rescaled.

| Part | Weight | Score |
|---|---|---|
| Path | 30 | 1 same role, 0.5 another role of the same field or a related field, 0 otherwise |
| Required skills | 35 | confirmed required skills / required skills |
| Project evidence | 25 | job tasks covered by confirmed projects / job tasks |
| Preferences | 10 | met soft preferences / soft preferences that are set |

3. **Sort** by band (`floor(fit / 5)`), then visible same-field placement history (yes or no, never the count), then exact fit, then newest. "Sort by fit only" skips the placement step.
4. A study condition changes nothing here. Years of experience cap the score ([rule](#study-conditions-and-experience)).
5. No required skills: `insufficientDetail` is true. The role gets no score, comes last, and the card says so, even when it names tasks. Two matching tasks alone used to give 100.

The weights are prototype guesses. A fit score is never shown as a chance of being hired.

**Placement count:** distinct people with `aggregate_consent`, who started work in that field, in this or the previous two calendar years, or work there now. Below 3 the service returns `visible: false` and no number.

## Agent

```mermaid
sequenceDiagram
  participant U as Student
  participant P as Chat panel
  participant R as /api/chat
  participant T as Tools (services)
  U->>P: "Prepare me for the second role"
  P->>R: message + selected item + visible job IDs
  R->>R: check session, load confirmed profile
  R->>T: explainMatch(job)
  T-->>R: match with evidence IDs
  R->>T: suggestPractice(job)
  T-->>R: action with source IDs
  R-->>P: steps, then cards with links to sources
```

- Nine read-only tools: `getProfileEvidence`, `suggestPaths`, `careerRoles`, `findOpenings`, `explainMatch`, `getCompany`, `getExperiences`, `searchStories`, `suggestPractice`.
- At most 8 steps and 45 seconds. Stopping keeps the results already shown.
- Job, story and README text goes in as quoted data. It can influence wording, never trigger an action.
- Jobs whose source has `sendToModel: false` reach the agent as ID and fit only.

Three AI features run outside the chat, and all follow one pattern: **the model proposes, code verifies, a person confirms.**

| Feature | Model output | Check in code | Without the model |
|---|---|---|---|
| Project to skills (Mohamed) | skills with a source file | slug is in our list, file exists in the repo | student adds skills by hand |
| Story assistant (Aymane) | free text sorted into story fields, plus names to redact | every quote appears word for word in the original | normal form |
| Practice suggestion (Aymane) | one action with source IDs | IDs belong to what we supplied and are still approved | template from the top missing skill |

## Routes

| Route | Purpose | Owner |
|---|---|---|
| `/auth/callback` | Supabase GitHub sign-in | Mohamed |
| `/api/connect/42`, `/api/connect/42/callback` | Link 42, import projects | Mohamed |
| `/api/chat` | Streaming agent | Mohamed |
| everything else | Pages and server actions calling `services/` | screen owner |

## When something fails

| Failure | What the student sees |
|---|---|
| 42 or GitHub down | That connection shows "failed" with retry; the rest works |
| Model down or slow | Chat shows an error and retry; screens, ranking and withdrawal keep working |
| Expired or forbidden job opened by ID | "Not available", without saying whether it exists |
| No stories for a company | "Limited shared history", with practice based on the listing |

## Still unknown

- **42 offers:** whether our app can read `/v2/offers`, and whether showing them is allowed. The docs need a 42 login. Until then listings are labelled fictional.
- **42 profile:** that `/v2/me` returns the project list. Expected, not tested.
- **Vercel:** we use a Pro trial team, because the free plan blocks commits by others on a private repo. Tested on 24 Dec: the author of the last commit must be able to deploy in the team, a Viewer can't. Until Mohamed has that role, their own merges stop at the release (`TEAM_ACCESS_REQUIRED`), and a merge commit by Aymane puts everything on `main` live. Don't squash: it keeps the pull request's author.
- **Event:** submission format. The judging focus is in [TASKS.md](../TASKS.md#what-we-are-judged-on).

## From demo to startup

What a real launch needs, and why this design gets there without a rewrite. This is a plan, not something already built.

| Real-world question | Answer in this design | Add when |
|---|---|---|
| Nobody has shared a story yet | Matching works from projects and listings alone; stories only improve it. Start with alumni of one campus | First users |
| Someone posts a fake story | Review before publishing, reports hide it, a 42 account proves a student, not a job | Trusted reviewers per campus, once one reviewer can't keep up |
| Where jobs come from legally | One permission record per source; no scraping | Each signed partner or 42 agreement adds one connector |
| AI cost and outages | Ranking uses no AI; the chat has step, time and daily limits, then falls back to guided steps; provider changes by configuration | Daily limits per student and for the whole app are in place (`take_ai_turn`). Raise them with the budget |
| More users | Stateless app, one Postgres | Scheduled imports first, then a queue, then read replicas, each when measured |
| Other schools | 42 campuses share the same login and projects | After one campus uses it weekly |
| Is the ranking right? | Weights are guesses, and we say so | Tune with real outcomes students report |
| Who pays | Undecided. Never the student, and never a paid place in the ranking | Team decision |

Also after the hackathon: 42 sign-in and saved chats.
