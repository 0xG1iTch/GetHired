# The career mission

[Delivery plan](implementation-plan.md) · [Screen requirements](ui-ux.md) · [Data flow](system-design.md)

## Current workspace · Mohamed

`/agent` opens on signed-in home visits and after successful GitHub sign-in with a saved path. New students and failed repository imports still go to Connections. The page uses the existing preferences, confirmed evidence, tracked stages and eligible listings. Its numbered roles set the initial chat order. Refresh recomputes the briefing. Opening a role keeps the in-memory conversation in the authenticated layout.

Students can confirm contributions, resume a mission draft and approve changes inline. The briefing uses the approved search and optional qualification. Students can compare roles, investigate requirements, draft a recruiter question, dismiss a role with a reason or restore it. Chat history lasts across in-app navigation and clears on a full reload.

## What the student experiences next

The mission is a search the student has approved. The agent uses it to choose the next useful action each time the workspace opens. The student can inspect the reasons, correct the inputs or go straight to any page.

**Example using fictional roles.** Mohamed confirms that he wrote the HTTP parser in Webserv. He selects backend internships in Rabat and reports that he lacks a master's degree. His first briefing could read like this.

> Start with the API internship. Your HTTP parser gives you a concrete example for the interview. The employer also asks for SQL, which you haven't confirmed. Another opening mentions a master's or equivalent experience. Check what the recruiter accepts before spending time on it.

**Investigate** opens the employer wording, the exact contribution and any approved applicant reports in separate sections. **Prepare** turns the gap into a sourced exercise. **Ask about equivalence** drafts a question for the student to copy. **Skip** dismisses the role after an explicit click. None of these actions sends a message to an employer.

After Mohamed applies externally he marks the role applied and chooses a follow-up date. When he returns on that date, the briefing asks whether there was a reply. Recording an interview brings preparation forward. Recording acceptance ends reminders for that role. Only an independently confirmed start of work and separate consent can affect placement totals.

## How the home chooses one action

Evaluate in order on entry, refresh and after a confirmed change. Keep other due items visible. Use the earliest follow-up date then stable role ID to resolve ties within a stage.

| First applicable state | Primary action | What the student can check |
|---|---|---|
| Interview with accessible listing | Prepare for interview | Confirmed project, missing skill and approved practice sources |
| Due follow-up for an active application | Review response or reschedule | Private stage and date. No automatic outreach |
| Insufficient evidence or direction | Confirm one contribution or review suggested paths | Why the suggestion is tentative. Allow manual selection and browsing |
| Mission awaits approval | Review search | Existing settings and proposed changes side by side |
| Eligible, detailed roles without a prior decision | Investigate the closest one. The home lists every offer with its score | Match reasons, education wording, missing skills, source date and any visible hiring history |
| Only unresolved education conditions | Clarify a requirement | Exact permitted wording, unknowns and a question to ask |
| No suitable unseen role | Resume a saved role, practise a recurring gap or edit preferences | Never relax a constraint silently. Show source outage separately |

Exclude completed, rejected, dismissed and withdrawn roles from active prompts. A missing listing can retain a private reminder without revealing stale employer information. Recompute after a correction. Do not claim the ranking changed unless the before and after results differ.

## What the agent does on a request

| Student request | Service work | Interactive result |
|---|---|---|
| “What fits me?” | Read confirmed evidence, suggest directions, identify uncertainty | The closest roles with a score, their proof and the next skill, and an editable mission preview |
| “Which is worth my time?” | Recheck visible IDs, compare fit, education conditions and permitted history | Side-by-side cards with one reason to prioritize or clarify |
| “Prepare me for the second one” | Resolve displayed ID, recheck access, read role and approved stories, retrieve practice | One exercise with sources and a link to that role |
| “Focus on Rabat” | Preview changed preferences and their effect | Confirm or cancel. Save through the authenticated form only |
| “I applied” | Resolve the role, ask for stage and optional follow-up | Review and save the decision, then refresh the briefing |

Render trusted application components from validated data. Never render model-provided HTML or execute commands in job or repository text. Students can reach the same actions without conversation. When the visible list is stale, ask which role they meant.

## What already works in the current interface

Open the Career agent on a detail page and choose **Help me get hired**. The agent reads confirmed contributions and suggests paths. Without confirmed work it asks for one concrete contribution. With evidence it fetches the ranked shortlist, explains the first detailed eligible role permitted for model use and cites a practice exercise. Ranking still uses saved preferences. Review a suggested path, then confirm or cancel. Confirmation rechecks the current suggestions and changes only the authenticated student's path.

Use **Compare first two** or **Prepare for role 2** after a shortlist. The chip identifies the active list. When both lists exist, switch to page order to refer to that ranking. Stale IDs are rejected. Asking for a fresh shortlist drops outdated context. Opening a role makes it the target of **Prepare for this role**.

The nine model tools are read-only. Guided mode runs supported questions through the same services without inference. It is available automatically with no model configured and can be selected during a provider outage. It does not handle arbitrary conversation. A new request checks approved stories again. Old chat text is not proactively removed from already open tabs. No chat history is saved across reloads.

Local verification uses fictional records, route streams and a simulated AI SDK model. The opt-in live check is `pnpm test:agent:live`. The 20-prompt threshold and three hidden-instruction cases require a configured inference provider. Live 42 offers remain disabled pending source permission.
