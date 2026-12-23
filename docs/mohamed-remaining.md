# Mohamed implementation handoff — 23 December

Implemented locally; no new completion ticks added. A5/A6/M3 were already ticked upstream in PR #12. Other task boxes await deployed verification and teammate review.

| Task | Local result | Still to verify |
|---|---|---|
| A1 | Existing Supabase session work preserved; sign-in and POST sign-out controls connected | GitHub OAuth on deployed app, refresh and second-account checks |
| A3 | 42 OAuth start/callback, user-bound state, PKCE parameters, bounded provider requests, atomic identity reservation/project import, disconnect and explicit reconnect | Register exact callback; verify 42's actual PKCE enforcement and `/v2/me` response with a real account. Do not remove PKCE if unsupported; resolve ARCH-11 first |
| A4 | Choose public GitHub repositories, paginate, revalidate ownership/public visibility, idempotent persistence | Real-account import and API rate limits |
| A5 | Existing 12+ fictional catalogue retained; persistent importer uses database policies only; display/rank/geography/expiry/retention checked on reads | Reviewer-authorized sources and companies must exist before catalogue upload; real source permissions remain a human decision |
| A6 | Existing deterministic path suggestions preserved | Deployed check |
| M1/M5 | Seven read-only tools, visible-list context, ordinal resolution, context chip, source links, eight steps, 45 seconds, stop/retry | Configured model streaming and real provider compatibility |
| M2 | Opportunities filters, role details, source dates, confirmed evidence, labelled fictional stories, empty/loading/error states, return-to-list anchor | Phone/keyboard checks with real data; Y3–Y6 community integration |
| M3 | Owned GitHub source files feed bounded extraction; unknown skills/invented files dropped; proposals saved without overwriting student decisions; manual projects and evidence work without AI | Structured output on configured model and real repository files |
| M4 | Saved path override and preferences feed current evidence into Aymane's unchanged deterministic scoring | Aymane review of matching adapter and deployed shortlist changes |
| M6 | 20 fictional prompts with expected tools, including three embedded-instruction cases; opt-in real-model runner | Run `pnpm test:agent:live`; require at least 18/20 and all three instruction cases passing. Local unit tests are not a model-evaluation pass |
| S3 | Provider adapters and evaluation runner are ready | Model/account credentials, spending limit, real tool + structured-output smoke check, and 42 offers permission decision |

## Configuration and database

For hosted use, the app needs `APP_URL`, Supabase URL/publishable key/secret key, 42 client ID/secret, and the three `MODEL_*` values. Keep actual values in untracked `.env.local` or deployment secrets. No new dependency was added.

Register `<APP_URL>/api/connect/42/callback` exactly with 42. Provider tokens are used only during the callback and never written to the database, logs, or response. Reconnecting refreshes completed/validated projects. The callback imports project metadata, not private 42 source code. GitHub source extraction reads only public repositories and only on the student's explicit request.

Aymane must review/apply `supabase/migrations/20261223020000_intra_import_functions.sql`. It adds two service-role-only functions. A profile-row lock serializes import and disconnect; unique identity reservations survive disconnect; project retries preserve evidence decisions. No existing migration or shared contract was changed.

`POST /api/jobs/catalogue` accepts `{ "jobs": [...] }` from a signed-in reviewer and requires the exact app Origin. It ignores no fields: extra `sources`/permission data is rejected. Store permission comes from the existing database source rows, never from uploaded policy claims. Companies/source records must be provisioned by the authorized backend first. To import fictional fixtures, submit only the `jobs` array from `fixtures/jobs.json` after provisioning its visibly fictional source/companies. Do not load fictional records as live listings.

## Boundaries requiring Aymane's review

The small sign-in, connections, and shell hooks are connected. `services/matching.ts` now reads jobs, evidence and preferences; `services/ranking.ts` remains unchanged. Real listings deliberately get no fictional placement boost. Real community services are still placeholders owned by Aymane, so Y3–Y6 must supply live counts/stories/practice before the full community flow is complete. Empty states say “Limited shared history”.

The chat does not replay client-supplied assistant text/tool outputs; it re-reads current sources for each turn. This prevents forged tool outputs and old withdrawn-story text from being sent back as trusted context. Current-run tool outputs still stream normally. Source-restricted jobs reach the model as ID and fit only.

## Verification

- The initial implementation passed 107 tests across 19 files, TypeScript and ESLint passed locally.
- All three migrations applied to disposable PostgreSQL 16 with synthetic Supabase roles/auth.uid; existing access/RLS checks and new `supabase/checks/intra-imports.sql` passed. This verifies SQL behavior, not a hosted Supabase OAuth/RLS deployment.
- Production Docker build passed with the current code. All private pages are dynamic even when credentials are absent at build time. Native Turbopack was blocked by the execution sandbox's worker-port restriction; the same production build succeeded inside Docker.
- Production container smoke passed: health endpoint, enabled sign-in link, five protected-route redirects, and signed-out chat returning 401. Temporary test containers were removed; the running app was not replaced.
- Live OAuth, model evaluation, deployed acceptance T01–T16, and responsive browser checks with authenticated data remain unverified. No additional task completion ticks were added beyond those already merged upstream.

## Sync

Final fetch found PR #12 (`c653152` / `d96f6fa`): A5/A6/M3 completion ticks, centralized `lib/model.ts`, stricter agent imports, and M3 tests. These code/test updates were incorporated without replacing the local persistent evidence implementation. The local Mohamed branch incorporates PR #12 via rebase onto origin/main. `gh` is unavailable. TASKS.md and the team map agree. No Trello connector was available and no cards, remote branches, or pull requests were changed.

Next: Mohamed completes S3 live configuration/verification; Aymane reviews the import migration and matching integration, then wires Y3–Y6. Both run deployed acceptance checks before marking tasks done.


## Local integration setup

Use Node 24 and Docker. The ignored `.env.local` holds the local provider settings below. Keep the three hosted Supabase values blank for local development. The local CLI supplies its own URL, publishable key and secret key in ignored development and Docker files.

- GitHub OAuth App for Supabase Auth uses `SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET`. The default local GitHub callback is `http://127.0.0.1:54321/auth/v1/callback`. For hosted Supabase enable GitHub in its Auth dashboard, use that project's callback and allow the app's `/auth/callback` URL. Public repository imports need no personal access token.
- 42 Intra uses `FORTYTWO_CLIENT_ID` and `FORTYTWO_CLIENT_SECRET`. Register the exact app origin followed by `/api/connect/42/callback`. This laptop currently uses `http://localhost:3001` for development when 3000 is busy.
- The model uses `MODEL_BASE_URL`, `MODEL_NAME` and `MODEL_API_KEY`. Use a compatible API base with tool calling and structured output. Set the spending limit at the provider. Run `pnpm test:agent:live` to evaluate the configured model on fictional inputs. This uses provider quota.

After filling in the GitHub settings, restart local Auth with `npx --yes supabase@3.7.0 stop` then run `make`. The startup script enables GitHub only when both values exist. Check the printed port against the registered 42 callback. The private development files take precedence over hosted keys in local development. Local Supabase security checks run against the real schema and roll back their test data. The 14 fictional catalogue records were loaded only in the local database. Fresh databases need the catalogue provisioned separately.
