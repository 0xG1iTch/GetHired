---
name: gethired-sync
description: Keep GetHired's code, TASKS.md, contracts, team map and Trello board telling the same story. Use at the start and end of every task, when a teammate pushed, before a merge or pull request, at each checkpoint, or when asked "are we in sync", "what changed" or "what's next".
---
# Keep GetHired in sync

Keep the four student questions in PRODUCT.md aligned with the outcome IDs in TASKS.md and the team map.


One owner per fact. Fix the copy, never the source, unless the plan itself changed.

| Fact | Source | Copies |
|---|---|---|
| Task, owner, order, due time, done-when, scope | `TASKS.md` | Trello, `docs/team-map.html` |
| Shapes and function signatures | `lib/contracts.ts` | `docs/contracts.md`, fixtures |
| Progress (doing, in review) | Trello | none |
| Finished | ticked box in `TASKS.md` on `main` | Trello Done |

Board: https://trello.com/b/SutI1Jr4/gethired-hackathon

## 1. Look
Run `node .claude/skills/gethired-sync/scripts/check.mjs`. It fetches, then lists incoming and outgoing commits, plan files changed by others, merge conflicts, open pull requests, and task IDs or owners that differ between `TASKS.md` and the map. It changes nothing in your files.

## 2. Take in teammates' work
- Read the diff of every plan file it lists before judging it. A commit message is not enough.
- No conflict: `git pull --rebase` on your own unpushed branch.
- Conflict in code: the folder owner's version wins (`TASKS.md`, "Who owns what").
- Conflict in the plan or contracts: never pick a side alone. Merge on a branch `merge/<topic>`, list each difference with a proposal in `TASKS.md`, and let both of us approve the pull request.
- Privacy, consent, counting and source permission rules: the stricter version wins.

## 3. Update the copies
- Trello through its connector, if this machine has it: match cards by the ID in the title (`A7`). Fix title, description, due time, label. Without the connector, list the changes for whoever has it.
- Card moves: branch started = Doing, pull request open = Review, box ticked on `main` = Done. Never move a card to Done from a claim: check its "Done when" on the deployed app.
- A task added, removed or moved: `TASKS.md` first (outcomes and order of work), then the map's task articles, then Trello.
- Changed `lib/contracts.ts`: the other owner approves; say in the pull request which functions their code must adapt.

## 4. Report
Four lines: what came in, what was out of step and is now fixed, what needs a decision and from whom, the next task for each person (first open item in the stated order with prerequisites met).

Pushing, opening or merging a pull request, and inviting people need the user's yes each time.
