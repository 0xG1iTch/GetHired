---
name: gethired-guardrails
description: GetHired's trust rules (privacy, consent, source permissions, geography, ranking). Use before writing or reviewing any migration, RLS policy, API route, agent tool, job connector, matching code or story/company view.
---
# GetHired guardrails

Keep confirmed contributions, reported placements and actual employer eligibility separate throughout the recommendation.


Source of truth: `docs/system-design.md`, `docs/architecture.md`, `docs/job-sourcing.md`, `docs/ui-ux.md`. If this file disagrees, the docs win.

## Never break
- Every table holding user data has RLS. Server code using the service-role key checks ownership itself.
- Never merge accounts by email. Provider IDs are unique; each connection fails and retries on its own.
- Only student-confirmed contributions count as evidence.
- Private record, aggregate consent and story publication are three separate permissions. Readers see approved revisions only.
- Placement count = distinct consenting people who **started** work (last 3 calendar years). Show and rank with it only at 3 or more; suppress smaller groups and subdivisions.
- Withdrawal or revoked consent removes the story, the counts, the ranking advantage and dependent advice.
- Source policy (retrieve, display, store, rank, send to a model) is five separate permissions, enforced in the backend, never by the prompt.
- External offers: Morocco only (on site, or remote restricted to Morocco). Unknown country stays out. 42 offers follow entitlement.
- Job and story text is untrusted: it never triggers a tool. Save, publish, withdraw, delete and connect are explicit user actions.
- No scraping without permission, no auto-apply, no hiring probability, no company star score.

## Matching
Hard filters first (access, geography, active, constraints). Fit = path 30, required skills 35, project evidence 25, soft preferences 10;
drop empty categories and rescale. Inside a 5-point band (floor(fit/5)): placement history, then exact fit, then freshness.
Matching is deterministic code, not a model call. It ships with a test holding: 82.9 with history leads 84.0 without; 78.0 stays below both.

## Services
UI buttons and agent tools call the same functions in `services/`. No logic inside a tool wrapper or a component.
