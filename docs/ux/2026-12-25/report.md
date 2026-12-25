# Phone check, 25 December 2026

`ux-check` on a local build with test accounts, after the change that keeps the chat on screen everywhere (UX-110) and reorders the job market (UX-111). Measured checks on 12 pages at 384 px (dark) and 8 pages at 1280 px (light), accessibility on 10 pages in both themes, three simulated students and four reviewers (three for the design, one for the code).

**Result:** no blocker found. The students' goals were tested before the last fixes and were not run again with new students. Each fix was checked in the browser instead. There is no total score, because the five-second test and the layout limits were not measured on every page. Goals alone give 23 of 40.

![Before (top) and after (bottom): the agent, the agent with the keyboard open, progress, the job market](phone-before-after.png)

The third pair shows two places on the same page: the top of Progress before, and its role map now.

## Goals, before the last fixes

| Student | Goal | Result | What slowed the student |
|---|---|---|---|
| First visit, laptop | Understand the first page | Done | "Career agent" appears three times |
| | Ask a question during setup, then get offers | Friction, about 8 steps | "Continue my setup" only moved the page a little |
| | Find which skill to learn next, and why | Friction | A wall of text, and three pages naming different skills |
| | Find where the offers are in Morocco | Not finished | The run reached its step limit |
| In a hurry, phone | Understand the first page | Friction | "Check with Capgemini" (check what?) |
| | Find an offer and track it | Friction, 3 to 4 steps | The chat's results had no "Track" |
| | Read the plan and ask about it | Friction, 2 steps | Asking left the plan for the chat |
| | Add a hackathon to the calendar | Friction, 5 steps | Events was hidden under "More tools" |
| | Find the role map | Friction, 3 steps | The map was cut at the edge |
| | Show the newest offers first | Done, 3 steps | Nothing |
| Basic English, phone | Understand the first page | Friction | "Project evidence", "direction", "Guided steps" |
| | Follow the page to some offers | Friction, about 6 steps | GitHub was a dead end, and every offer said "Fit 0%" |
| | Learn how a student got in | Done, 3 steps | Nothing |
| | Say what the job market page tells you | Friction, 3 steps | Hidden under "More tools" |

## Fixed

| Severity | Finding | Fix | File |
|---|---|---|---|
| 4 | With the keyboard open, 32 px were left for the chat | 286 px: only the messages and the box stay | `components/chat/use-keyboard.ts`, `app/(app)/agent/workspace.css` |
| 3 | Setup and the plan replaced the chat | The chat box is always there, and the next step is a suggestion | `app/(app)/agent/workspace.tsx` |
| 3 | A new answer landed above the setup | The question goes to the top with its answer under it | `components/chat/chat-panel.tsx` |
| 3 | Results in the chat had no "Track" | "Track" on every card | `components/chat/results.tsx` |
| 3 | "What should I learn next?" gave three weeks of text | One skill first, one week of work, then the offers that ask for it | `agent/career-brief.ts` |
| 3 | Every offer said "Fit 0%" before a direction was chosen | "No match yet", and what to do about it | `components/chat/results.tsx`, `lib/opportunity-advice.ts` |
| 3 | "Add GitHub projects" was a dead end without GitHub | A "Connect my accounts" button | `app/(app)/settings/projects/import/page.tsx` |
| 2 | Events and the job market were hidden in the phone menu | "More tools" is open on phones | `components/shell/nav.tsx` |
| 2 | "Ask agent" covered text | It folds to an icon when the page scrolls | `app/studio.css` |
| 2 | The role map was squeezed | It slides sideways, centred on the chosen role | `components/paths/role-map.tsx` |
| 2 | "Investigate", "Check with X" were unclear | "Check first", "Start with X" | `lib/opportunity-advice.ts`, `app/(app)/agent/briefing.tsx` |
| 2 | After saving, the button still said "Track this offer" | "Saved." and "Save changes" | `components/profile/tracker.tsx` |

## Measured, after the fixes

| Check | Result |
|---|---|
| Sideways scroll, words cut in two, squashed lists, tabs that touch | 0 |
| Serious or critical accessibility problems | 0 |
| Moderate accessibility problems | 1: heading order on `/stories` |

## Still open

| Severity | Finding |
|---|---|
| 3 | Progress, the plan and the offers can each name a different next skill, because each one counts differently. They need one shared rule. |
| 2 | On a 768 px tablet, the market map scrolls inside the page. |
| 1 | Links use three different styles. |

## Not tested

- A real iPhone or Android phone. The keyboard was simulated.
- Answers from the AI model. The local app has none, so every answer came from guided mode.
- Real students.
