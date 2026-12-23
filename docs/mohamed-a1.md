# Mohamed: A1 and evidence persistence

Implemented locally for A1 and the persistence/ownership part of M3. **Not marked complete on the deployed app.** Shared contracts, Aymane's screens, services, database files and migrations are unchanged.

## What now happens

1. `/auth/sign-in` starts GitHub OAuth through Supabase, with PKCE and an HTTP-only cookie.
2. `/auth/callback` exchanges the code, removes GitHub provider tokens from the persisted app session, creates a profile if missing, and redirects to `/connections`. Returning students keep their preferences. Failed exchanges return to `/sign-in?error=1`.
3. `proxy.ts` refreshes app-session cookies before rendering and passes the updated cookies to both the server request and browser. Responses are private and not cacheable.
4. `identity.getViewer()` validates the user through Supabase Auth. Reviewer and connected-42 flags come from owner-filtered database queries. No credentials means no demo identity. Existing page guards redirect signed-out visitors to `/sign-in`; chat returns 401.
5. Projects, connections and evidence are loaded for that user. GitHub connection status comes from the verified Supabase Auth identity; 42 status comes from `provider_identities`.
6. Manual evidence checks project ownership, then inserts a confirmed row. Confirm/reject updates only the status on an owned row. Every subsequent read uses Postgres, including after a server restart. A duplicate project/skill/source is refused without overwriting the existing claim or decision.
7. `POST /auth/sign-out`, with the configured app origin, clears the current session. No GET sign-out endpoint exists.

Private services recheck the supplied Viewer's user ID against the authenticated session. Database requests use the publishable key and that student's session, **not** the secret/service-role key. Explicit owner filters and existing RLS both apply (ARCH-19, ARCH-20, ARCH-44). Foreign record IDs return the same not-found response as missing IDs.

## Configuration and Aymane handoff

Use the existing `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` settings. Set the new `APP_URL` to the public app origin, including the actual development port, for example `http://localhost:4000`. Use HTTPS in production. Keep all values in untracked local environment files or deployment secrets.

S2 must supply the existing account and community migrations, enable **GitHub as the only sign-in provider**, and allow `<APP_URL>/auth/callback` in Supabase Auth's redirect URLs. GitHub's OAuth app callback points to Supabase's `/auth/v1/callback`, not this app route. No email-based account merging is implemented here.

The sign-in button is now a normal anchor to `/auth/sign-in`, and the shell includes a POST sign-out form. See `mohamed-remaining.md` for the subsequent imports, preferences, role pages, and agent integration.

Supabase Auth is authoritative for GitHub sign-in; this change does not insert a duplicate GitHub row into `provider_identities`. A3 continues to own the separate 42 linking flow.

## Scope boundaries

- A3/A4 project import routes and services now exist; see `mohamed-remaining.md` for configuration and remaining live verification. Manual projects can also be added on the profile.
- `proposeEvidence` now reads bounded files from an owned public GitHub repository, verifies model proposals against those files and canonical skills, and persists proposals without overwriting decisions. Other project sources use manual evidence.
- The subsequent matching adapter now consumes current evidence and preferences using Aymane's unchanged scoring functions. Real community counts and stories still await Y3–Y6 integration.
- No fixture fallback, schema changes, provider-token database storage, or shared contract changes were added.

## Verification

Local results: **69 tests passed across 11 files; TypeScript and ESLint passed; `git diff --check` passed.** Production build could not complete: the first attempt could not fetch the existing Google Fonts; the network-enabled retry reached a Turbopack CSS-worker error because this execution environment refused a local port bind. No layout or build configuration was changed to work around it.

Automated coverage includes owner-filtered reads, forged Viewer refusal, foreign project/evidence refusal, signed-out access, persisted confirm/reject through fresh clients, duplicate handling, runtime input validation, trusted privilege lookup, auth callback errors, cookie propagation, and same-origin sign-out.

Persistence tests use the real Supabase PostgREST client with a fake transport retaining rows across fresh clients. That transport intentionally does **not** enforce RLS, so those tests verify application ownership checks independently. OAuth route tests mock Supabase; they do not prove a live GitHub exchange or RLS.

Before marking A1 complete, use the deployed app with two test accounts: complete GitHub sign-in, refresh a protected page, confirm/reject evidence and restart the app, repeat a foreign-ID request as the second account, then sign out. Run Aymane's A8 database access checks against the running Supabase instance. Local Supabase was not running during this change.

## Dependencies and references

Added exact versions: `@supabase/ssr` 0.12.7 and `@supabase/supabase-js` 2.121.0. Both declare the MIT license (ARCH-06). No proprietary SDK was added.

Implementation follows the installed Next.js proxy/cookies/route-handler guides and the official [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client) and [GitHub auth guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-github).
