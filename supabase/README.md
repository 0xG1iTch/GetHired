# What the agent can remember

A student should be able to correct a contribution, keep work history private and return to an application without losing their place. Keep evidence and application state scoped to the account. A consenting placement can support an aggregate. A public story requires its own review. Live 42 cards stay out of these tables.

## Delivery receipts

Apply [the receipt migration](migrations/20261225000000_delivery_receipts.sql) after earlier migrations and before serving the new client. The unique key combines owner, channel and operation. No request body is stored. Claims clean up receipts older than 48 hours. The client queue expires at 24 hours.

`claim_delivery` derives identity from the session. `save_career_once` writes a tracker update or goal and the receipt in one transaction under row policies. Run [the rollback test](../tests/delivery.sql) on a disposable test database. See [recovery cases](../docs/connectivity.md).

## Local setup

Run `make`. It starts the database on your laptop with every table below, and prints the address of its dashboard. The app gets its local keys by itself.

```mermaid
erDiagram
  profiles
  provider_identities
  projects ||--o{ evidence : "proves skills"
  sources ||--o{ jobs : "allows"
  companies ||--o{ jobs : "offers"
  companies ||--o{ company_aliases : "also called"
  companies ||--o{ experiences : "happened at"
  experiences ||--o| stories : "told in"
  stories ||--o{ story_versions : "redacted as"
  story_versions ||--o{ story_reports : "reported in"
  reviewers
  ai_usage
  ai_days
  ai_testers
  events ||--o{ event_submissions : "sent as"
  offer_checks
  admin_changes
  settings
```

`profiles`, `provider_identities`, `projects`, `evidence`, `experiences`, `stories` and `reviewers` belong to a signed-in user (`auth.users`).

## Student actions and storage

| Task | Who | Tables | Good to know |
|---|---|---|---|
| sign-in | Mohamed | `profiles`, `reviewers` | Supabase stores the users. Create the profile at first sign-in. `isReviewer` = the user finds a row in `reviewers` |
| import | Mohamed | `provider_identities`, `projects` | Write with the secret key, on the server only |
| skills | Mohamed | `evidence` | The student can add, delete and change `status`, never rewrite a claim |
| jobs | Mohamed | `sources`, `jobs` | Create the source and the company first. Check `allow_store` in code before saving |
| paths | Mohamed | `profiles` | Paths themselves live in `fixtures/` |
| ranking | Aymane | `evidence`, `jobs`, `profiles` | |
| companies, counts | Aymane | `companies`, `company_aliases`, `experiences` | Counts come from the `career_placements` function, which returns only groups of 3 or more and leaves out fictional companies and `reviewed = false`: a reviewer confirms them first (ARCH-E6). Demo companies are counted in `services/matching.ts` instead: their fictional people plus the viewer's own consented record. Deleting an experience removes its consent and its story by cascade. Only students with a linked 42 account count. Known employers are seeded; a name a student types waits for `review_company`, which confirms it, joins it to a known company or refuses it |
| stories | Aymane | `stories`, `story_versions`, `story_reports` | Students only write drafts. Send, approve and withdraw are the functions `submit_story`, `review_story` and `withdraw_story`; a trigger hides a reported story. Reviewers are added by hand in `reviewers`, and nobody can approve their own story. A refusal carries a reason only the author reads. One student can send 5 reports a day, because each one hides a story at once |
| People and questions at a company | Aymane | `company_questions`, `question_reports`, two switches on `experiences` | `company_people` lists who can be asked: their own yes and an open profile, read fresh each time. A question and its answers share one table that only the author reads; everyone else goes through functions (`send_question`, `company_board`, `withdraw_question`, `report_question`, `questions_to_review`, `review_question`). `missed_skills` compares refused applicants with `hired_skills`, and leaves out every group of 1 or 2 |
| AI limits | Aymane | `ai_usage`, `ai_days`, `ai_testers` | Only the function `take_ai_turn` counts. Testers (us and the demo account) are added by hand in `ai_testers`: 40 questions a day instead of 10 |
| Offers and companies students add | Aymane | `job_submissions`, `company_submissions` | Only the owner reads a submission. `review_offer` and `review_company` publish, join or refuse it, for reviewers only, and never say who sent it. A new company typed in an offer or an experience has no submission row: the reviewer adds its facts |
| Automatic offer check | Aymane | `offer_checks` | `start_offer_check` hands out one slot every 6 hours. The row keeps what was found, added, closed and not sure |
| Events | Aymane | `events`, `event_submissions` | Everyone reads published ones, a student also their own. `review_event` publishes or refuses, for reviewers only |
| Admin MCP | Aymane | `admin_changes`, `settings` | Written by the server only. `jobs.hidden` is a reviewer's own mark, so the automatic check never reopens that offer |
| News at followed companies | Aymane | `career_decisions`, `story_versions`, `jobs` | No table of its own. `published_at` is the first approval of a story, `live_since` the day an offer became visible, and `news_seen_at` what the student already saw. Triggers set the first two |
| Story search | Aymane | `story_vectors` | Server only: `closest_stories` returns ids of approved stories, then the student's own session reads the text. Vectors are made at the first search after a story is published |

## Rules

- Use the signed-in user's client, so the database hides what isn't theirs. The secret key skips every rule: server only, and only for imports and new unreviewed companies.
- `insert` into `story_reports` without `.select()`: a reporter can't read reports back.
- Changing a table: add a new file with `npx supabase@3.7.0 migration new <name>`, never edit an old one. Turn on row level security and grant access in the same file, because new tables are closed by default.
- Run `checks/rls.sql` and `checks/access.sql` against a disposable test database. New table with private data: add it to `access.sql`.
- `node --env-file=.env.development.local scripts/access-test.mjs` asks the public API for every private record as the wrong student (A8). Local database only. It fails when a new table isn't covered.
- `scripts/demo-reset.sql` puts the demo back to its start (`docs/demo.md`). It only touches fictional records of the accounts in `ai_testers`.
