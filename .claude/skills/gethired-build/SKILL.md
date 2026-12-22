---
name: gethired-build
description: How to build GetHired during the hackathon (stack, order, lanes, cut list). Use when starting a feature, splitting work, picking a library or deciding what to drop.
---
# Building GetHired

Owners, tasks, checkpoints and cut list: `TASKS.md`. Design: `docs/system-design.md`. Read only your lane and the current checkpoint.

## Stack
Next.js App Router + TypeScript, Tailwind + shadcn/ui, Supabase (Auth, Postgres, RLS), Vercel AI SDK + Zod, Vercel.
Model access: `@ai-sdk/openai-compatible` with base URL, model and key from server environment variables, not a vendor SDK or the AI Gateway.
Layout: `docs/architecture.md` "Suggested layout". Pin versions at setup; check current vendor docs before using an API from memory.

## Order of work
1. Build against `lib/contracts.ts`. Changing it needs the other owner's approval. Stub your functions with fixtures before making them real.
2. Deployed shell with fixtures, then replace fixtures one integration at a time.
3. One thin path end to end (profile -> shortlist -> role -> company story -> practice tip) before any breadth.
4. Integrate at each checkpoint; `main` always deploys.

## Rules
- Judged on the idea and a system that would work for real ("What we are judged on" in `TASKS.md`). Go fast on screens; be careful with access rules, counting, ranking and AI checks.
- A feature outside "Must have" waits until every Must have works.
- Fictional records stay in `fixtures/`, labelled as fictional in the UI.
- Agent: 8-step limit, timeout; browsing, ranking and withdrawal work with the model down.
- An integration blocked for over an hour becomes a labelled fixture; note it for the demo.
