# How GetHired reaches a recommendation

The test for a system change is whether a student can trace a recommendation back to their own work, a current requirement or a permitted community signal.

## Read path

1. Next.js resolves the signed-in student through Supabase Auth. An optional linked 42 identity belongs to that account.
2. Services read confirmed contributions, preferences and application history under access policies. Unconfirmed suggestions remain reviewable.
3. The eligible catalogue feeds deterministic matching. Community aggregates can break close ties. The live 42 tab has a separate per-user request path.
4. [Workspace services](../services/workspace.ts) assemble the next step. [Advice](../lib/opportunity-advice.ts) distinguishes technical gaps from questions for the employer. Application state can move a follow-up ahead of a new role.
5. React renders the brief before the first chat message. The agent uses scoped tools for questions. Shared services keep the explanation consistent with the screen.

## What changes between visits

| Trigger | Effect | Boundary |
|---|---|---|
| Confirm or reject evidence | Recompute relevant skills and matches on the next read | A repository alone never proves an individual contribution |
| Scheduled board check | Update eligible openings and queue uncertain cases | A provider outage cannot prove a role closed |
| Published story or consent change | Refresh permitted context | Do not expose suppressed counts or private text |
| Application update | Change the next action and follow-up | Tracker state is separate from public experience |
| Idle refresh or return | Re-read current priorities | No autonomous recruiter contact |

## Delivery and recovery

The signed-in layout installs a tab-scoped recovery layer. Selected application and goal saves also have a durable outbox. Apply the additive receipt migration first. See [connectivity](connectivity.md) for retry boundaries and [database setup](../supabase/README.md) for ownership.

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

The deployment target is `gethired` in the `gethired-1337` Vercel team. A previous release failed with `TEAM_ACCESS_REQUIRED` because the commit author lacked deployment access. Check the author’s team role before merging. Verify the promoted revision separately from GitHub checks.

**To switch deploying on:** add the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` and `SUPABASE_PROJECT_REF`, then the variable `DEPLOY_ENABLED` = `true`. Don't also connect the repository inside Vercel, or everything deploys twice.


## Failure review

Run [acceptance checks](implementation-plan.md) with two accounts. Confirm a failed model call leaves deterministic guidance available, a missing source remains visibly unknown, and a repeated operation cannot apply an old tracker change over a newer one. Preserve the last working deployment on failure.
