---
name: gethired-demo
description: Verify GetHired and prepare the hackathon demo and pitch. Use at a checkpoint, before the freeze, or when writing the pitch, slides or submission.
---
# Demo and pitch

Show how a student with no professional experience uses a project to choose a direction and challenge an uncertain degree requirement.


## Verify
Run acceptance tests T01 to T16 in `docs/implementation-plan.md` on the deployed build, with two accounts (use the playwright tools).
Report each as pass, fail or not tested. Also: no stories, no offers, unknown geography, expired job, provider down, model down, phone width.

## Demo (3 minutes)
Follow "Three-minute demonstration" in the plan. The moment to land: a new contribution changes the ranking while fit scores stay the same.
- Say which sources are live and which data is fictional. Never claim an untested integration or a real hire.
- Seed with a reset script for synthetic records only; keep a recorded backup video.

## Pitch
Problem, one student's story, live demo, why 1337's shared knowledge is the part others can't copy, what is built vs planned.
Text goes through the `write` skill. Follow "What we are judged on" in `TASKS.md`: idea and real problem first, then AI, then why the system would survive real use ("From demo to startup" in `docs/system-design.md`).
Say what is built and what is planned. Never claim "unique", user numbers or student quotes without a source.
