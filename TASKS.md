# GetHired tasks and roadmap

Submission: **Thu 24 Dec 2026, 14:00**. We submit at 12:00 and keep two hours spare.
How it is built: [system design](docs/system-design.md). Shared types: [`lib/contracts.ts`](lib/contracts.ts).
See it as a picture: open [`docs/team-map.html`](docs/team-map.html) in a browser. Track progress on the [Trello board](https://trello.com/b/SutI1Jr4/gethired-hackathon). If they differ, this file wins.
This file replaces the owners A to D and the hour-by-hour schedule in `docs/implementation-plan.md`. Its acceptance tests T01 to T16 and demo script still apply.

## One plan from two

On 22 Dec two plans were written at the same time: this one, and Abderrahmane's full specification in `docs/`. The product, services, agent tools and ranking are the same in both. **Proposed merge, final when we both approve it (S4):**

| Topic | We build | From |
|---|---|---|
| Product rules, privacy, counting, story lifecycle, source permissions | As specified, none dropped | `docs/`, `README.md` |
| Model access | OpenAI-compatible endpoint set by environment variables | `docs/architecture.md` ARCH-05 |
| Path label strong or tentative, "needs confirmation" jobs, last-checked date | Added to `lib/contracts.ts` | `docs/contracts.md` |
| Shapes in code | One file, `lib/contracts.ts` | this plan |
| IDs | Supabase UUIDs and slugs, not prefixed ULIDs: `auth.uid()` in access rules is a UUID | this plan |
| "The second one" in chat | The request carries `visibleJobIds`; the spec's request has no list | this plan |
| Project evidence score | Jobs list task slugs; free-text responsibilities can't be scored without a model | this plan |
| Demo data | The demo account and its fictional records count among themselves, so Atlas can go from 2 to 3. They never mix with real records | both, needed for the demo |

**Docker, in S1:** the app image, checked in CI, and a local Supabase for development. **After the hackathon:** hosting all of Supabase ourselves (ARCH-04, PLAN-13), event outbox, saved conversations, request replay by `requestId`, Zustand workspace store, license and import-boundary checks in CI, partner job feeds, equivalent-job grouping.

Old owner letters: A = Mohamed (database: Aymane), B = Aymane, C = Aymane (agent and job sources: Mohamed), D = Aymane (chat and opportunity screens: Mohamed).

## What we are judged on

From Aymane, 22 Dec (no official rules page seen yet): the idea and how well it solves a real problem count most. Vibe coding is expected, so hand-written code earns nothing extra. The system must be one a real startup could run, not only a showcase.

| Judges look for | Our answer | They see it in |
|---|---|---|
| Unique idea | Students' own project evidence plus what 1337 students lived at each company, in one ranking | One new contribution moves the list, fit scores unchanged |
| Real problem | Students don't know which job fits their projects, and company knowledge stays in private chats | Opening story, plus what real students told us |
| AI that matters | It turns projects into skills, sorts stories, explains and prepares. It never ranks or publishes | Each AI output shows its source; code checks it, a person confirms |
| Strong engineering | One service layer, access rules in the database, exact ranking, permission per job source | Architecture picture and the decisions table |
| Works in real use | AI down, 42 down, no stories yet, private data: each has an answer | Turn the AI off live, the app still works |

So: vibe code the screens fast. Spend care on access rules, counting, ranking and AI checks, where a mistake breaks trust. When late, cut screens before cutting any of those.

## Who owns what

Abderrahmane left on 22 Dec. The A tasks keep their codes (A1 to A8) so cards, branches and pull requests still match, but each has a new owner.

| | Mohamed (@0xG1iTch) | Aymane (@shank187) |
|---|---|---|
| **Lane** | Everything that comes from outside, and the agent | Data, ranking, community and delivery |
| **Why** | Has the 42 developer access; LLM apps, tool calling, evals | Full-stack, wants backend and AI; ranking uses the company counts |
| **AI part** | Agent, project-to-skills | Story assistant, practice suggestion. Ranking has none, on purpose: it must be exact |
| **Screens** | Profile, paths and preferences, opportunities, role, chat | Shell, sign-in, connections, experience, company, review |
| **Folders** | `agent/`, `sources/`, `app/api/{chat,connect}/`, `app/auth/`, `components/chat/`, `services/{identity,evidence,jobs,paths}.ts`, `lib/oauth.ts`, `app/(app)/{profile,paths,opportunities}/` | `supabase/`, `lib/supabase/`, `services/{matching,ranking,companies,experiences,stories,practice}.ts`, `app/(app)/{companies,experiences,review,connections}/`, `components/shell/`, `scripts/` |

Every service already exists as a placeholder on fictional data (`services/identity.ts`, `evidence.ts`, `matching.ts`, `community.ts`). Replace yours behind the same functions. `community.ts` stays the entry point for companies, experiences, stories and practice. `suggestPaths` is written in `services/paths.ts` and called from `matching.ts`, so we don't edit the same file.
Start everything: `make` (needs Docker running, and Node 24 through nvm). It prints the addresses, and moves to free ports when one is busy. `make docker` runs the production image, `make stop` stops everything, `make check` before a pull request, `make help` lists the rest.

You own a folder: you decide inside it and you review PRs that touch it.

## Shared between us

| Shared thing | Keeper | Rule |
|---|---|---|
| `lib/contracts.ts` | both | Frozen at checkpoint 0. A change needs the other to approve |
| `supabase/migrations/` | Aymane | One new file per change, never edit an old one. Mohamed reviews; if Mohamed needs a table, Mohamed adds a file and Aymane reviews |
| `fixtures/paths.json` (roles), `lib/skills.ts` (skill names) | both | The skills we know. A skill a student types is kept apart, and a reviewer sees that it is new |
| `fixtures/*.json` (demo data) | Aymane | Fictional and labelled as such |
| `components/ui/` (shadcn) | Aymane | Add components freely, don't restyle them |
| Role page | Mohamed | Aymane supplies the "Others encountered" and practice blocks as components |
| `.env.example` | whoever adds a variable | Names only. Real keys go through a private channel, never git or the group chat. Add each new name to `lib/env.ts` and `.env.example` together; read values only through `lib/env.ts` |
| `main` | both | Always deploys. Short branches, one PR per task, reviewed by the other |

Who waits for whom, so stub these first:

| Function | Made by | Used by |
|---|---|---|
| `getViewer` | Mohamed | both |
| `listEvidence`, the job catalogue | Mohamed | Aymane (ranking) |
| `findOpenings`, `explainMatch` | Aymane | Mohamed (screens, agent) |
| `getExperiences`, `suggestPractice` | Aymane | Mohamed (agent, role page) |

**Stub rule:** by checkpoint 1 every function above exists and returns fixture data in the contract's shape. Nobody waits for the real one.

## Roadmap

| Checkpoint | When | The deployed app can |
|---|---|---|
| **0. Setup** | Tue 20:00 | Open on a public URL; keys work; contracts frozen; 42 offers decided |
| **1. Skeleton** | Wed 01:00 | Sign in, see a ranked fixture shortlist, get one streamed tool answer in chat |
| *sleep* | 01:00 to 08:00 | |
| **2. Personal** | Wed 14:00 | Import projects, confirm evidence, see the shortlist change |
| **3. Community** | Wed 21:00 | Choose a path, publish a story after review, move a close tie with a third contribution, get a cited practice tip |
| **4. Feature freeze** | Thu 01:00 | Show one full run of the acceptance scenarios, with failures listed |
| *sleep* | 01:00 to 07:00 | |
| **5. Ready** | Thu 10:00 | Run the demo twice in a row without help; backup video recorded |
| **6. Submitted** | Thu 12:00 | Submission sent and opened from another device |

At each checkpoint: 15 minutes together, on the deployed app, not on a laptop. Not there? Cut from the list below, don't move the checkpoint.

## Order of work

Do your tasks in this order. Each cell is due at its checkpoint.

| Due | Mohamed | Aymane | Both |
|---|---|---|---|
| Tue 20:00 | S3 | S1 | S4 |
| Wed 01:00 | M1, A1, M2 on fixtures | S2 first, Y1, A2 | stubs |
| Wed 14:00 | A3, A5, M3 | Y2, Y3, A7 | |
| Wed 21:00 | A6, M4, M2 on real data, M5 | Y4, Y6, Y5 | |
| Thu 01:00 | A4, M6, M7, Y9 | A8, Y10, Y11, Y12, Y7 | T1 |
| Thu 06:00 | review of Y13 to Y15 | Y13, Y14, Y15 | |
| Thu 10:00 | help with T2 | Y8 | T2 |
| Thu 12:00 | | | T3 |

A1 waits for S2, so S2 comes before anything else on Tuesday night. A4 and Y7 come last because they are the first to drop.

| Feature | Tasks |
|---|---|
| Sign in and connect | A1, A3, A4, Y1 |
| Prove skills | M3 |
| Choose a path | A6, M4, Y12 |
| Find a role | A2, A5, A7, M2, Y10, Y11, Y13 |
| Learn from students | Y2, Y3, Y4, Y5, Y7, Y14 |
| Prepare with the agent | M1, M5, M6, M7, Y6 |
| Foundation and delivery | S1 to S4, A8, Y8, Y9, Y15, T1 to T3 |

## A task is finished when

1. Its "Done when" line is true on the **deployed** app.
2. Type check, lint and tests pass in CI.
3. New logic has a test. New user data has an RLS policy, tried with a second account.
4. Loading, empty and error states exist, and it works at phone width and by keyboard.
5. Fictional data is labelled.
6. The other one reviewed the PR, and the box here is ticked in that same PR.

## Tasks

Trello **Done** means merged and live. A box here also needs its "Done when" checked, signed in, on the live site. That check is T1, so many finished tasks are still open here.

### Setup, until Tue 20:00

- [ ] **S1 · Aymane** · Scaffold Next.js, Tailwind, shadcn/ui, `.nvmrc` with Node 24, CI, Docker image, Vercel. **Done when** the pipeline is green, and a commit from each of us reaches the public URL.
- [ ] **S2 · Aymane** · Supabase project, GitHub OAuth app, all 13 tables with RLS. Start here: `supabase/README.md`. *Due Wed 01:00, before A1.* **Done when** we can both connect and user B reads none of user A's rows.
- [ ] **S3 · Mohamed** · Model key with a spending limit; register the 42 app; call `/v2/me` and `/v2/offers`. The model sits behind an OpenAI-compatible endpoint; check one tool call and one structured output. **Done when** the results are written under "Decisions" below, including live offers yes or no.
- [ ] **S4 · All** · Read "One plan from two" above and `lib/contracts.ts` together for 20 minutes. **Done when** we both approved the merge pull request and it is on `main`.

### Mohamed: accounts, jobs, profile and agent

- [ ] **A1** · GitHub sign-in, `getViewer`, protected pages. *Needs S1, S2.* **Done when** signed-out visitors land on sign-in and the session survives a refresh.
- [ ] **A3** · Link 42 and import projects; token discarded. The linking rules and their tests are merged (`services/identity.ts`, `lib/oauth.ts`, PR 3); connect them to the database and the real route. They still accept an import after a disconnect: refuse it until the student reconnects. *Needs S3, A1.* **Done when** it works with a real account, a wrong `state` is refused, a failure can be retried, and one 42 account can't be linked to two users.
- [ ] **A4** · Import chosen public GitHub repos. *Needs A1.* **Done when** importing twice creates no duplicates and a 42 failure leaves GitHub data alone.
- [x] **A5** · Job catalogue import through the source policy, 12 or more jobs. *Needs S2.* **Done when** tests reject a non-Moroccan job, an unknown country, an expired job and a source without `store`.
- [x] **A6** · Path list and `suggestPaths` (at least backend, systems, DevOps). *Needs the `listEvidence` stub.* **Done when** it returns up to three paths with evidence and an uncertainty, and still answers with no evidence.
- [ ] **M1** · Chat panel and `/api/chat` with one tool on fixtures. *Needs S1, S3.* **Done when** the answer streams on the deployed app with its tool step shown.
- [ ] **M2** · Opportunities list and role page on fixtures, then real data. *Needs S4, later A7.* **Done when** the three sections (employer asks, you can show, others encountered) show their sources, and going back keeps the list position.
- [x] **M3** · Project to skills: proposals with a source, then confirm or reject on the profile screen. *Needs A3 or its stub.* **Done when** invented files and unknown skills are dropped by code, and adding by hand works with the model off.
- [ ] **M4** · Paths and preferences screens. *Needs A6.* **Done when** the student can override the suggestion and the shortlist updates.
- [ ] **M5** · All read-only tools (nine today), the context chip, the step and time limits, stop and retry. *Needs A7, and Y6 or its stub.* **Done when** "prepare me for the second role" uses the list on screen and links a real source.
- [ ] **M6** · Agent checks: 20 prompts with expected tools, including 3 with instructions hidden in a job or story. *Needs M5.* **Done when** at least 18 pass and all 3 hidden instructions are ignored.
- [ ] **M7** · Added 23 Dec: the agent home with the student's mission, applications, action plan and the landing page (PR 30, 31, 33). **Done when** a returning student opens on one next action, and the landing page works on phone and laptop.
- [ ] **Y9 · Mohamed** · Full UI and UX design pass over the real screens, moved from Aymane on 23 Dec. The look from Y1 is version 1. *Needs Y5, M2, M4.* **Done when** the demo path looks like one product on laptop and phone, with no sideways scrolling and no accessibility errors.

### Aymane: ranking, community, its AI, and delivery

- [x] **A2** · Matching engine as pure functions. *Needs S4.* **Done when** tests show 82.9 with history above 84.0 without, 78.0 below both, empty parts rescaled, and "fit only" ignoring history.
- [ ] **A7** · `findOpenings` and `explainMatch` on real data. *Needs A2, A5, M3, Y3.* **Done when** rejecting the HTTP evidence changes the shortlist on the deployed app.
- [ ] **A8** · Access test with two accounts. *Needs Y4.* **Done when** a script requests every private table and record by ID as the wrong user and gets nothing.
- [x] **Y1** · App shell, navigation, sign-in and connections screens, chat slot. *Needs S1.* **Done when** every section opens on desktop and phone, and each connection shows its own status.
- [ ] **Y2** · Companies with aliases (tables exist since S2), short experience form with skip. *Needs S2.* **Done when** save and skip both lead on to the profile, and a second account can't see the record.
- [ ] **Y3** · `getPlacementSummaries` and the consent switch. *Needs Y2.* **Done when** tests show interviews and unstarted offers don't count, duplicates count once, 2 people stay hidden, and removing consent hides the count again.
- [ ] **Y4** · Stories: draft, preview, submit, review, approve, report, withdraw. *Needs Y2.* **Done when** readers see approved text only, never the author, and withdrawal removes it at once.
- [ ] **Y5** · Company page and the "Others encountered" block. *Needs Y4.* **Done when** it filters by field and shows "Limited shared history" when empty.
- [ ] **Y6** · AI practice suggestion with sources. *Needs Y4, `explainMatch`.* **Done when** every suggestion links an approved story or the listing, a withdrawn story is never cited, and the template appears with the model off.
- [ ] **Y7** · AI story assistant: free text into fields, names flagged for removal. *Needs Y4.* **Done when** a quote missing from the original is refused by code and nothing is saved without the contributor's click.
- [ ] **Y8** · Demo data, reset script, three-minute script, backup video. *Needs checkpoint 3.* **Done when** reset then demo works twice in a row and touches fictional records only.
- [ ] **Y10** · Added 23 Dec: live offers and real companies in two sections, skills suggested from projects, 42 and GitHub duplicates joined, story search by meaning (PR 32). **Done when** a new account gets its skills suggested without typing, and every live offer opens the employer's page.
- [ ] **Y11** · Added 23 Dec: add an offer from its text, review of offers, student stories, My profile (PR 34). **Done when** the real AI reads a pasted offer, and a second account sees it only after a reviewer approves it.
- [ ] **Y12** · Added 24 Dec: career map with 17 scored roles, add a company, own skills, city picker (PR 35). **Done when** the agent explains a role with the real AI, and a company one account adds is published by the other.
- [ ] **Y13** · Added 24 Dec: offers stay in step with 14 employers' boards 4 times a day, applying by email is explained, pasted texts are read better, experience caps the score, a degree never hides an offer. Rules: `docs/job-sourcing.md` 4.1. **Done when** the timer has run by itself on the live app, added at least one offer, and Review shows the unsure ones.
- [ ] **Y14** · Added 24 Dec: facts and logos for the companies, "1337 at this company" and how to reach an alumni, anonymous answers from our student form, events and hackathons by interest. **Done when** a second account sees an event only after a reviewer publishes it, and no form answer is counted in "worked here".
- [ ] **Y15** · Added 24 Dec: reviewers manage offers, events and companies from Claude or ChatGPT. Guide: `docs/admin-mcp.md`. **Done when** Aymane adds, closes and undoes one offer from a phone, and a student account is refused.

### Together, from Wed night

- [ ] **T1** · Run acceptance tests T01 to T16 in `docs/implementation-plan.md` on the deployed app. Each runs the other's. **Done when** each is marked pass, fail or not built.

| Lane under test | Acceptance tests | Run by |
|---|---|---|
| Mohamed | T01, T03, T04, T05, T06, T11, T13, T14, T16 | Aymane |
| Aymane | T02, T07, T08, T09, T10, T12, T15 | Mohamed |

- [ ] **T2** · Fix failures only. No new features.
- [ ] **T3** · Submission text and links, checked against the judging criteria.

## If we are late, cut in this order

1. Story assistant (Y7); the normal form stays
2. Live 42 offers; the labelled catalogue stays
3. GitHub import (A4); 42 projects and manual entry stay
4. Reporting a story, and editing an approved one
5. Preferences beyond engagement type and city

Never cut: RLS, consent and withdrawal, the tie-break, sources on every answer, labels on fictional data.

## Decisions

| When | Decision | By |
|---|---|---|
| 22 Dec | GitHub to sign in; 42 linked through our own route | proposed in the system design |
| 22 Dec | Model through an OpenAI-compatible endpoint | Abderrahmane |
| | One plan from two (table above) | S4, both |
| 22 Dec | Two people from now on: tasks split again (above), nothing cut. Proposed by Aymane, final when Mohamed approves this pull request | both |
| 23 Dec | Live 42 offers stay off: their permission isn't confirmed yet ([career mission](docs/agent-workflows.md)). Linking a 42 account works | Mohamed |
| 23 Dec | OpenAI `gpt-5.6-luna`, with a daily limit per student and for the whole app | both |
| 22 Dec | Judging focus: idea, real problem, AI, startup-grade system (section above) | Aymane |
| 23 Dec | Job list says why a role fits and what to do next; companies are sorted for the student, no rating. Preferred skills, languages, length, contact requests and connects stay out. Details: [docs/scoring-and-network.md](docs/scoring-and-network.md) | proposed by Aymane, final when Mohamed approves |
| 23 Dec | The AI may read the facts of real offers, never their text or the quoted study condition. A text a student pastes is sent to it once and never stored | Aymane |
| 24 Dec | No score reaches 100: offers and roles stop at 95 and say what would raise them | Aymane |
| 24 Dec | A degree or study year in a listing is quoted on its page, and never filters, moves or lowers an offer. Replaces the degree check (PROD-14) | Aymane |
| 24 Dec | Missing years of experience cap the score: 80, 60, then 40. Adds `Job.minYears` and `Match.experience` to `lib/contracts.ts` | proposed by Aymane, final when Mohamed approves |
| 24 Dec | A clear offer from an employer's own board publishes itself, by fixed rules. Unsure ones wait on Review (SRC-40, SRC-41) | Aymane |
| 24 Dec | Reviewers can manage the catalogue from their own assistant. Students' stories are never sent to it | Aymane |
| | Submission format, and whether judges read the repository | ? |

## Local implementation checkpoint — Mohamed, 23 Dec

The local work for A1, A3, A4, A5, A6 and M1–M5 is implemented with the remaining integration limits recorded in [Mohamed's handoff](docs/mohamed-remaining.md). M6 has a 20-prompt live evaluation runner; its model results have not been measured. The A5/A6/M3 ticks were already merged upstream in PR #12. No new completion ticks were added for this local pass: deployed verification, provider configuration, and teammate review still apply. Aymane should review the new 42 import migration, small shell/sign-in connections, and `services/matching.ts` integration. The ranking algorithm and shared contracts are unchanged.
