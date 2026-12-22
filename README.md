# GetHired

> Turn your 1337 projects into career opportunities, and learn from the students who got there before you.

GetHired is an agentic career platform for 1337 students and alumni. It helps students understand which career paths fit their work, find relevant internships and junior jobs, and prepare using firsthand experiences from other 1337 applicants and employees.

The product connects three kinds of information. Intra and GitHub describe the student's learning and projects. Job offers describe what employers need. Community contributions describe where 1337 students have worked and what they encountered during recruitment.

**Project status**

This repository currently documents the planned hackathon MVP. The flows and capabilities below describe the intended product. Integration access, live coverage and implementation status will be recorded as the team builds it.

**Why we are building this**

A student may have built a shell, an HTTP server or a containerized application and still struggle to answer a practical question. Which internship should I apply for, and which part of my work proves I can do it?

Company knowledge is also scattered across private conversations. One student knows how a technical interview went. Another knows which team welcomed a 1337 intern. GetHired makes that experience available to the next applicant through voluntary contributions.

Our goal is for a student to leave their first session with a direction, a relevant opportunity and a concrete preparation action.

**Who uses GetHired**

| Student | What they need |
|---|---|
| Looking for a first internship | Career guidance, relevant offers and help explaining their projects |
| Already working or previously employed | A way to share their company, field and experience, and explore their next role |
| Applied or interviewed without joining | A way to share interview stages, assessment themes and advice |

These are different journeys within one account. Sharing an experience is always optional, and students with no experience get the same access to discovery.

**The student journey**

1. **Register and connect.** The student creates an account and connects 42 Intra and GitHub. They choose which available projects and public repositories to include. Each connection has its own status so a failed import does not erase other work.
2. **Add experience early.** While the profile imports run, we ask whether the student has worked, interned or applied at a company. A short entry captures the company, role, field, approximate date and outcome. They can skip or keep the record private. Detailed stories can come later.
3. **Confirm personal contributions.** GetHired translates projects into possible skills and shows the supporting evidence. The student confirms what they personally built. For example, they can claim the HTTP parser in a shared Webserv project while leaving out a teammate's socket implementation.
4. **Explore career directions.** The agent suggests up to three paths with reasons and uncertainties. Backend engineering, systems programming and DevOps are possible directions, depending on the student's actual work. The student can choose another interest and revise their path later.
5. **Define the search.** The student chooses internship or junior job, field, location, availability and preferences such as compensation. They can use controls or describe the goal in chat.
6. **Discover opportunities.** The shortlist combines career fit, skills, project evidence and preferences. Relevant 1337 work history can help distinguish closely matched roles. Every result explains what supports it and what remains unknown.
7. **Learn about the company.** The student reads approved experiences about application routes, interview stages, question themes, coding assessment formats, responsibilities and mentorship. Reports remain attached to a role and approximate year.
8. **Prepare and apply.** The agent suggests one useful next action based on the student's gaps and available sources. The student follows the required application link and submits externally.
9. **Return and contribute.** A student can report a later interview, unanswered application, rejection, offer or started internship. They choose whether that experience remains private, contributes to grouped statistics or becomes a published story.

```mermaid
flowchart TD
    A[Register and connect Intra and GitHub] --> B[Review projects and contributions]
    A --> C[Optional experience entry]
    C --> B
    B --> D[Choose a career direction]
    D --> E[Set preferences and discover offers]
    E --> F[Explore company experiences]
    F --> G[Prepare and apply externally]
    G --> H[Return with an outcome]
    H --> I[Choose what to share]
    I --> F
```

**How the agent fits**

The agent accompanies a usable platform. Students can browse, filter, edit and contribute through ordinary screens. They can also ask the agent to carry out a sequence of steps and bring the relevant result into the workspace.

> Find me a backend internship in Casablanca at a company where 1337 students have worked, then tell me what I should prepare.

For that request, the agent consults the confirmed profile, searches eligible offers, checks comparable community history, explains the matches and opens an opportunity with a preparation suggestion. It remembers the selected role and preferences so follow-ups such as “Why this one?” have a clear meaning.

The agent can ask focused questions when evidence is missing. It shows where an answer came from and proposes changes for review. The student controls profile corrections, publishing and external applications.

The first version demonstrates agency through coordinated actions within a session. Recurring discovery and proactive notifications are planned enhancements.

**The community knowledge**

Company pages are organized around useful experience. Students can describe how they applied, the stages they reached, topics they discussed, the format of a coding assessment and what they learned while working there.

Employment history and interview history serve different purposes. Only someone who confirms starting a job or internship can contribute to a placement count. An interview account can still improve preparation. A report of no reply does not prove rejection or explain its cause.

Company information is field-specific wherever the data supports it. A report about backend internships cannot establish hiring experience in DevOps. Missing reports mean limited shared information. Past placements do not guarantee a future offer.

Private records, permission to contribute to grouped totals and permission to publish a story are separate choices. Contributors preview their text, can withdraw it and can update outcomes. Public stories exclude identifying details and confidential assessment material.

**Where opportunities come from**

- **42 Network** contains worldwide offers available through the approved Intra integration and the student's access.
- **Morocco** contains external listings located in Morocco, including remote positions explicitly restricted to Morocco under our initial scope.

Every offer retains its source, freshness and required application link. We use permitted feeds, APIs and employer contributions. Partner results with limited reuse rights stay outside the permanent catalogue. See the [job sourcing plan](docs/job-sourcing.md) for the integration decisions still to resolve.

**MVP priorities**

| Priority | Features |
|---|---|
| Must have | Registration and both profile connections, optional early experience entry, editable evidence, career guidance, company directory, reviewed stories, sourced offers, explainable matching and the contextual agent |
| Nice to have | Conversational story interviews, recurring searches, alerts, CV generation, comparisons, application tracking, mock interviews and learning quests |
| Dropped | Automatic applications, universal company friendliness scores, predicted acceptance rates, compulsory contributions, referral credits, unauthorized scraping and confidential assessment banks |

The first release should prove that the combination of student work and community knowledge improves a real choice. Success means the student can name a relevant role, explain why it fits and identify something useful to prepare.

**Example journey**

Mohamed confirms that he built an HTTP parser and configured Docker services. He chooses backend and finds two similarly suitable internships. Atlas Labs, a fictional company, has publishable reports of 1337 backend interns, which helps distinguish its offer. An approved applicant story mentions SQL joins. The agent suggests practicing that topic and points to the source. The original employer requirements remain visible, and Mohamed decides whether to apply.

**Project documents**

| Document | Purpose |
|---|---|
| [Tasks and roadmap](TASKS.md) | Who does what, shared parts, checkpoints and when a task is finished |
| [System design](docs/system-design.md) | The version we are building: data model, matching, agent and decisions |
| [UI and UX](docs/ui-ux.md) | Screens, navigation, agent behavior, contribution states and responsive layouts |
| [Job sourcing](docs/job-sourcing.md) | Worldwide Intra scope, Morocco filtering, candidate providers and source permissions |
| [Architecture](docs/architecture.md) | Proposed stack, data model, matching, agent tools and updates |
| [Implementation plan](docs/implementation-plan.md) | Priorities, ownership, build sequence, acceptance checks and demo |

These documents replace earlier planning drafts for repository work. They describe a proposed build, with technical choices remaining working assumptions.
