# GetHired

**A career agent for 1337 students making the jump from projects to a first internship or job.**

The central problem is uncertainty. Where do I belong in the job market, and how do I get there?

A student finishes the curriculum. They can debug a server and explain how they tested it, but have never held an engineering title. A backend internship asks for a master’s degree. A second listing says little about education but needs a skill they cannot yet demonstrate. Which deserves their afternoon?

GetHired turns that decision into a conversation grounded in the student's work, the employer's words and the experience other 1337 students choose to share.

[Open GetHired](https://gethired-psi.vercel.app) · [Product brief](PRODUCT.md) · [Try the walkthrough](docs/demo.md) · [Work remaining](TASKS.md)

## Four questions the product must answer

| What the student asks | What the agent brings back |
|---|---|
| Where do I fit? | A direction suggested by confirmed skills, the projects behind it and an alternative to compare. The student chooses. |
| What can I show without a job title? | A specific contribution to discuss, the skill it demonstrates and a practice question about a decision or trade-off. |
| Where is applying worth my time? | A short set of opportunities with an action for each. Technical fit, degree wording and previous placements appear separately. |
| What is holding me back? | One gap linked to actual roles, a practical exercise and a way to bring the resulting evidence back into the search. |

## Follow one decision

1. **Connect and confirm.** Sign in with GitHub. Link 42 or add projects yourself. Correct the proposed skills and identify your part in team work. Work history and community contributions are optional.
2. **Set a direction.** Compare roles against that evidence. Choose a path, internship or job, locations and availability. Change your mind at any time.
3. **Open Career Agent.** Before typing, see the most useful action. Interviews and due follow-ups can take priority over discovery. A fresh shortlist shows at most three priorities in the briefing.
4. **Check the reasoning.** Ask “Why the second one?” Compare requirements with your confirmed work. If a listing mentions a diploma, read the wording and edit a question for the recruiter. A previous 1337 hire cannot settle eligibility.
5. **Act and return.** Track an application, prepare an interview, skip a poor match or practise one missing skill. Confirm new evidence and the next briefing recalculates. Only the student decides what to send.

## What the agent can decide

| Recommendation | Meaning |
|---|---|
| Apply now | Strong evidence, all explicit required skills covered, no known issue in the details checked. Review the original first. |
| Investigate | A condition, missing detail or uncertain fit is worth clarifying. |
| Prepare first | Demonstrate a named skill before investing in this application. |
| Skip for now | A closer opportunity deserves attention. Nothing is dismissed without the student's action. |
| Monitor | An employer attached to an active application has no other priority role. Watch for new openings or approved stories. |

## What is live, private or simulated

The regular search uses authorized Moroccan listings and the student's own submissions. The 42 Intra tab uses a fresh student OAuth check for worldwide offers. Those cards are transient and do not enter the ranked catalogue, chat or background monitoring. The existing scheduled board check feeds the regular search. Personalized decisions are recomputed when the workspace loads or refreshes.

Demo data is labelled. A technical score measures overlap, never a probability. No placement history is shown for groups of fewer than three consenting students. Silence about a degree is an unknown. GetHired cannot see an employer's internal filters.

## Run locally

Install Node 24 and Docker. Use the repository Makefile.

```sh
make
make check
make stop
```

Configuration names are in [.env.example](.env.example). Use a private environment file for credentials. Apply migrations in order, including delivery receipts, before deploying the client. See [database setup](supabase/README.md) and [release checks](docs/system-design.md).

## Read by task

- [Student experience](docs/ui-ux.md) and [Swiss design](DESIGN.md)
- [Agent behavior](docs/agent-workflows.md), [matching decisions](docs/scoring-and-network.md) and [application drafts](docs/cv-plan.md)
- [Offer sources](docs/job-sourcing.md), [identity](docs/mohamed-a1.md) and [review operations](docs/admin-mcp.md)
- [Architecture](docs/architecture.md), [contracts](docs/contracts.md), [connection recovery](docs/connectivity.md) and [acceptance plan](docs/implementation-plan.md)
- [Team map](docs/team-map.html) and [learning guide](docs/learn/README.md)

## Product safeguards

| ID | Rule |
|---|---|
| PROD-01 | Contribution MUST be optional. "No experience yet", "skip" and "keep private" MUST all lead to the same guidance and discovery screens. |
| PROD-02 | Records MUST be private by default. Permission to join anonymous totals and permission to publish a story MUST be separate choices. |
| PROD-03 | Only a confirmed started job or internship counts as a placement. Interviews, rejections, unanswered applications and unstarted offers MUST NOT increase a placement count. |
| PROD-04 | Placements MUST count distinct consenting accounts once per company and field. Groups below three contributors MUST be suppressed, including inside agent tool results and ranking. The overall count MUST be computed separately and MUST NOT be derived by summing fields. |
| PROD-05 | Missing data MUST be treated neutrally. Show "Limited shared history", never a negative label. |
| PROD-06 | Every path suggestion, match and preparation tip MUST show a visible source or a stated uncertainty. The app MUST NOT fabricate a source. |
| PROD-07 | The agent MUST NOT link accounts, change profiles, publish, withdraw, delete or apply to jobs. Only explicit authenticated user actions MAY do these. |
| PROD-08 | Employer requirements and applicant reports MUST stay visually and semantically separate. A past hire MUST NOT waive a stated eligibility requirement. |
| PROD-09 | A fit score MUST NOT be presented as a hiring probability. Access MUST NOT require contribution, credits or payment. |
| PROD-10 | Every stored offer MUST carry a source ID and MUST pass the source policy contract before reaching a student, the agent, the shared catalogue or an external model. |
| PROD-11 | GetHired MUST NOT provide universal company ratings, predicted acceptance odds, automated applications or confidential assessment banks. |
| PROD-12 | Demo and fixture data MUST be visibly labeled and isolated from real statistics. |
| PROD-13 | The signed-in home MUST offer a next action grounded in current, authorized data before any prompt. Refresh MUST preserve student decisions. |
| PROD-14 | Keep technical scores, educational conditions and placement history separate. Study wording may prompt a question and change the recommended action. It cannot lower technical fit, exclude a listing or establish the student's qualifications. |
