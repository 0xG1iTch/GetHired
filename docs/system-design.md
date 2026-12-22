# GetHired system design

[Product overview](../README.md) · [Tasks and roadmap](../TASKS.md) · [Architecture proposal](architecture.md) · [Job sourcing](job-sourcing.md) · [UI and UX](ui-ux.md)

The version we build: three people, submission Thu 24 Dec 2026, 14:00. It narrows `architecture.md` and `contracts.md` (full specification by Abderrahmane); where they differ, this file wins until the submission.
Shapes and function signatures live in code, in [`lib/contracts.ts`](../lib/contracts.ts), and are not repeated here.

## What it must do

One student goes from "here are my projects" to "here is a role, why it fits, and what to practise", and one contributor's experience visibly improves that answer for the next student.

Size: a demo with tens of users, dozens of jobs, a few dozen stories. So one Next.js app and one Postgres. No queue, cache, vector database or separate backend.

What matters most, in order: private data stays private, results are explainable, the app still works when the model or 42 is down.

## Overview

```mermaid
flowchart LR
  subgraph Browser
    S[Screens]
    C[Chat panel]
  end
  subgraph Next.js on Vercel
    SA[Pages and server actions]
    CH[POST /api/chat]
    AG[Agent, read-only tools]
    SV[services/]
  end
  S --> SA --> SV
  C --> CH --> AG --> SV
  SV --> DB[(Supabase Postgres + RLS)]
  SV --> EXT[42 API, GitHub API]
  AG --> LLM[Model provider]
  SV --> LLM
```

The one structural rule: **screens and agent tools call the same functions in `services/`**. A tool wrapper only validates arguments and calls a service. The agent has no write tools; when a change is needed it returns a proposal card, and the student's click runs the server action.

## Decisions

| Decision | Why | Cost, and when to revisit |
|---|---|---|
| Sign in with GitHub through Supabase Auth | Built-in provider, fastest route to a session | 42-only sign-in waits until after the hackathon |
| Link 42 with our own OAuth route, not a Supabase custom provider | 42 publishes no OIDC discovery (checked 22 Dec) and Supabase documents no user-field mapping for custom OAuth2. Our own route is small and predictable | We own the `state` check and the token exchange |
| Import 42 projects inside the callback, then discard the token | No provider tokens stored, so none to leak | Refreshing means reconnecting |
| Accounts link only by an explicit click | Supabase auto-links sign-ins that share a verified email. With GitHub as the only sign-in, that never triggers | Recheck before adding a second sign-in provider |
| Matching is plain TypeScript, no model | Same input, same order; testable; works with the model down | Hand-written skill list |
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
| `companies`, `company_aliases` | canonical companies | any signed-in user | server |
| `experiences` | private record, `aggregate_consent` | owner | owner |
| `stories` | author, company, field, raw draft | owner | owner |
| `story_versions` | redacted text, status, revision | owner; reviewers once submitted; everyone signed in when approved | server |
| `story_reports` | reason, reporter | reviewers | any signed-in user, own row |
| `sources`, `jobs` | policy and listings | Morocco: any signed-in user. 42: only with a linked 42 account | server |

- `story_versions` never contains the author. The link to the author is in `stories`, which only the owner can read.
- Withdrawing a story sets every version to `withdrawn` in one transaction.
- Default to the signed-in user's Supabase client, so RLS applies. The secret-key client lives in `lib/supabase/admin.ts` (server only) and is used in three places: provider import, job import, placement counts. Each use checks access itself.
- Update policies need both `USING` and `WITH CHECK`.

## Matching

1. **Filter out:** no access to the source, outside the geography rule, expired, wrong engagement type.
2. **Score each part from 0 to 1.** An empty part is left out and the weights are rescaled.

| Part | Weight | Score |
|---|---|---|
| Path | 30 | 1 same field, 0.5 related field, 0 otherwise |
| Required skills | 35 | confirmed required skills / required skills |
| Project evidence | 25 | job tasks covered by confirmed projects / job tasks |
| Preferences | 10 | met soft preferences / soft preferences that are set |

3. **Sort** by band (`floor(fit / 5)`), then visible same-field placement history (yes or no, never the count), then exact fit, then newest. "Sort by fit only" skips the placement step.
4. A hard condition the listing leaves unclear (for example education) gives `needs-confirmation`, quotes the listing, and stays out of the ranked list.
5. No required skills and no tasks: `insufficientDetail` is true, and the card says so.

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

- Seven read-only tools: `getProfileEvidence`, `suggestPaths`, `findOpenings`, `explainMatch`, `getCompany`, `getExperiences`, `suggestPractice`.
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
| `/auth/callback` | Supabase GitHub sign-in | Abderrahmane |
| `/api/connect/42`, `/api/connect/42/callback` | Link 42, import projects | Abderrahmane |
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
- **Vercel:** whether the free plan deploys commits by all three of us from a private repo.
- **Event:** submission format. The judging focus is in [TASKS.md](../TASKS.md#what-we-are-judged-on).

## From demo to startup

What a real launch needs, and why this design gets there without a rewrite. This is a plan, not something already built.

| Real-world question | Answer in this design | Add when |
|---|---|---|
| Nobody has shared a story yet | Matching works from projects and listings alone; stories only improve it. Start with alumni of one campus | First users |
| Someone posts a fake story | Review before publishing, reports hide it, a 42 account proves a student, not a job | Trusted reviewers per campus, once one reviewer can't keep up |
| Where jobs come from legally | One permission record per source; no scraping | Each signed partner or 42 agreement adds one connector |
| AI cost and outages | Ranking uses no AI; the chat has step and time limits; provider changes by configuration | Per-user daily limit before opening to a campus |
| More users | Stateless app, one Postgres | Scheduled imports first, then a queue, then read replicas, each when measured |
| Other schools | 42 campuses share the same login and projects | After one campus uses it weekly |
| Is the ranking right? | Weights are guesses, and we say so | Tune with real outcomes students report |
| Who pays | Undecided. Never the student, and never a paid place in the ranking | Team decision |

Also after the hackathon: 42 sign-in and saved chats.
