# Whose work counts toward a recommendation?

A project can have several contributors. Authentication establishes who is asking. Evidence review establishes what the student can claim. Exercise both before trusting a career suggestion. See [P3 and D3](../TASKS.md).

## What now happens

1. `/auth/sign-in` starts GitHub OAuth through Supabase, with PKCE and an HTTP-only cookie.
2. `/auth/callback` exchanges the code, removes GitHub provider tokens from the persisted app session, creates a profile if missing, and redirects to the connection settings. Returning students keep their preferences. Failed exchanges return to `/sign-in?error=1`.
3. `proxy.ts` refreshes app-session cookies before rendering and passes the updated cookies to both the server request and browser. Responses are private and not cacheable.
4. `identity.getViewer()` validates the user through Supabase Auth. Reviewer and connected-42 flags come from owner-filtered database queries. No credentials means no demo identity. Existing page guards redirect signed-out visitors to `/sign-in`; chat returns 401.
5. Projects, connections and evidence are loaded for that user. GitHub connection status comes from the verified Supabase Auth identity; 42 status comes from `provider_identities`.
6. Manual evidence checks project ownership, then inserts a confirmed row. Confirm/reject updates only the status on an owned row. Every subsequent read uses Postgres, including after a server restart. A duplicate project/skill/source is refused without overwriting the existing claim or decision.
7. `POST /auth/sign-out`, with the configured app origin, clears the current session. No GET sign-out endpoint exists.

Private services recheck the supplied Viewer's user ID against the authenticated session. Database requests use the publishable key and that student's session, **not** the secret/service-role key. Explicit owner filters and existing RLS both apply (ARCH-19, ARCH-20, ARCH-44). Foreign record IDs return the same not-found response as missing IDs.

## Configuration

Use `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `APP_URL`. Allow the app's `/auth/callback` in Supabase Auth. Configure the GitHub callback against Supabase Auth. Keep credentials in private settings.

## Two-account test

Confirm a skill for student A. Refresh the page and reopen the session. Student B must be unable to read, change or replay that decision. Reject a suggested skill on A and check the updated advice. Repeat after a network interruption. Verify access policies against a real test database, since mocked transports cannot establish row-level isolation.

[Database](../supabase/README.md) · [Delivery](connectivity.md) · [Acceptance checks](implementation-plan.md)
