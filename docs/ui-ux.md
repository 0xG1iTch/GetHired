# GetHired UI and UX

[Product overview](../README.md) · [Architecture](architecture.md) · [Build plan](implementation-plan.md)

This specification describes the intended MVP experience. Names, employers and example numbers are fictional unless explicitly connected to a real source.

**Application structure**

Use persistent navigation for Opportunities, Career paths, Companies, My profile and My experiences. Returning students land on their shortlist. A contributor can go directly to a company without setting up a search.

The main workspace holds the current record. A collapsible agent panel sits alongside it on desktop. On tablets it becomes a drawer, and on phones it occupies a separate full-screen view with a return action. Preserve filters, scroll position, selected records and unsaved edits when opening or closing chat.

A visible context chip identifies the selected role or company. Chat supports suggested actions and free text. Show actual completed tool steps, such as “Checked 12 listings,” only when the operation reports that result.

**Screen sequence**

| Screen | Content and primary action | Agent role |
|---|---|---|
| Registration | Sign in through a supported provider, then connect the second. Explain what the student will discover. | Brief introduction. No compulsory conversation. |
| Connections | Independent Intra and GitHub statuses, selected repositories, retry and continue controls. | Explain why an import needs clarification. |
| Early experience | Worked or interned, applied or interviewed, no experience, skip. Capture a short record. | Help select the correct company and field. |
| Profile review | Imported projects, possible skills, evidence locations and personal contribution confirmation. | Ask focused questions about uncertain ownership. |
| Career paths | Up to three directions, supporting projects, an uncertainty and a choose action. | Compare paths and respect the student's interests. |
| Search preferences | Role type, chosen field, location, start period, compensation and acceptable unknowns. | Turn natural language into a proposed editable search. |
| Opportunities | All eligible, 42 Network and Morocco scope controls. Source, location, freshness and explanation on cards. | Search, filter and explain ordering. |
| Role details | Employer requirements, student evidence, gaps and comparable 1337 experiences. | Suggest one next action for this exact role. |
| Company | Overview, current openings, interviews and working experiences filtered by field. | Retrieve relevant accounts and cite them. |
| Experience editor | Private draft, sharing choices, preview, submit for review and withdrawal. | Optional help clarifying wording without inventing events. |

**Onboarding behavior**

Keep experience collection short enough to complete while profile imports run. A quick employment record asks for company, role, field, internship or job, approximate year and whether work actually started. An application record asks for the stage reached and outcome. Do not force detailed interview questions on someone who only received no reply.

Skipping must lead to the same profile and discovery screens. Save onboarding progress so students can reconnect later. Imported skills stay provisional until the student confirms the underlying contribution. Each claim can be removed and the next recommendation reflects the correction.

**Opportunity details**

Opening a role preserves the shortlist. Show three visually distinct sections with source labels.

- **Employer asks** presents current requirements, responsibilities, education wording and application details.
- **You can show** maps confirmed personal work to those requirements. Unsupported skills remain visible as unknown or gaps.
- **Others encountered** displays comparable interview or work experiences, with role, broad date and source account.

Provide **Open original offer** using the destination required by the source. A click never records an application as submitted. Company history can break a close fit tie, and **Sort by fit only** removes that influence. Avoid presenting a fit score as the probability of being hired.

**Company experience and sharing**

A student can read a useful story without contacting its author. Include application route, stage sequence, question themes, assessment format and advice. Separate interview-only experiences from reports of started work.

| State | What the contributor sees | What readers see |
|---|---|---|
| Private draft | Editable record and sharing controls | Nothing |
| Submitted | In review, with withdraw action | Nothing until approved |
| Approved | Published revision and edit or withdraw actions | Only approved, redacted content |
| Edited | New revision awaiting review | Previous approved version, unless withdrawn or reported |
| Reported | Hidden pending review | Story unavailable |
| Withdrawn | Confirmation and optional retained private record | No story or dependent preparation card |

Aggregate permission is an independent checkbox. A person may authorize grouped placement counts without publishing a story. They can revoke either choice separately. Deleting an experience removes both. A small group may remain undisclosed even after a contribution is saved.

**The agent's interactions**

For “Find me an internship and help me prepare,” show a shortlist, open the chosen role, retrieve the relevant company accounts and offer one practice task. For “I didn't build that part,” show a proposed profile correction and let the student confirm it. For “Share this,” open the publication preview with explicit audience and approval controls.

Ask questions through compact choice cards with a free-text alternative. Mark a submitted answer so it cannot be sent twice. Tool errors get a retry action and preserve the last valid view. Background updates never take focus from a draft.

**Empty and unavailable states**

| Situation | Response |
|---|---|
| No public repositories | Manual contribution entry and a student-reported label |
| Too little career evidence | Tentative suggestions and a question about interests |
| No company stories | Listing-based preparation with a clear source label |
| No placement history | “Limited shared history,” with no negative judgment |
| No matching jobs | Explain restrictive filters and offer specific changes for confirmation |
| Expired or inaccessible role | Stop recommending it and offer related eligible roles |
| Model unavailable | Keep browsing, editing, ranking and withdrawal usable |
| 42 access required | Offer connection or reconnection without exposing the restricted content |

**Design references**

Use the interaction patterns examined in Reactive Resume's [assistant dock](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/dock.tsx), [question cards](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/question-card.tsx) and [approval UI](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/tool-approvals.tsx) as references. These are design inspirations, not dependencies already adopted by GetHired.

Use semantic controls, keyboard navigation, restored focus after closing panels and text labels alongside colors. Do not hide required actions behind hover. On a phone, keep the selected item visible when switching between workspace and conversation.
