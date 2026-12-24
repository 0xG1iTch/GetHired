# Phone usability archive and regression guide

For the next phone check, ask a student to identify the project supporting a role, read the diploma condition, draft a clarification and save a follow-up while offline. Check the composer and pending indicator with the keyboard open. Record the new results against [the screen guide](../../ui-ux.md).

The original results below apply to the tested build only.

# Phone check, 24 December 2026

`ux-check`, quick mode, on a local production build with a test account. Two parts: measured checks on 22 pages with every tab, the menu and the agent panel, on touch screens of 360, 390 and 768 px (plus 667 and 844 px sideways on 7 pages), and one simulated student in a hurry on a 390 px phone.

**Result:** no blocker left on the phone. There is no total score: quick mode uses one persona and one first screen, so it can't be compared with the last full run (about 79/100).

![Before (top) and after (bottom): live offers, a company, the agent](phone-before-after.png)

## Goals, before the last fixes

| Goal | Result | What slowed the student |
|---|---|---|
| Find an internship and track it | Done with friction, 5 steps | "This role has left your shortlist" sounded like a loss |
| Learn how a student got in | Done, 4 steps | Nothing |
| Find a hackathon and add it to the calendar | Done up to Google Calendar, 3 steps | Nothing |
| Find which skill to learn next, and why | Done, 3 steps | "Before you tracked that offer, Python came first" |
| Add an offer (stopped before submitting) | Done, 9 steps | A long form; the title and company were not read from the pasted text |

## Fixed

| Severity | Finding | Fix | File |
|---|---|---|---|
| 3 | Every field was under 16 px, so an iPhone zooms in on each tap | 16 px on touch screens | `app/studio.css` |
| 3 | After tracking, the message sounded like the offer was lost | "Saved. This offer is now in your applications." | `app/(app)/agent/workspace.tsx` |
| 2 | Menu, search, close buttons and about 100 links were 16 to 28 px high | At least 32 px, 44 px for the menu, search and close buttons | `app/studio.css` |
| 2 | "Track this offer" opened its form below the visible part | The form scrolls into view | `app/(app)/agent/workspace.tsx` |
| 2 | The chat box covered the lower third of the agent page | Its options and warning share one line | `app/(app)/agent/workspace.css` |
| 2 | "You show 5 of 11 skills" next to 71% looked like an error | One line says what else the score counts | `app/(app)/agent/workspace.tsx` |
| 2 | The orange text under "Learn next" had too little contrast | Normal text, orange border | `components/paths/roles.css` |
| 2 | Offer cards gave the score a row of its own | The score sits under the logo | `app/studio.css` |
| 1 | "STMicroelectroni / cs" broke inside the word | Smaller company name on phones | `app/studio.css` |
| 1 | Rows that scroll sideways gave no hint | They fade at the edge | `components/events/events.css` |
| 1 | An orange border could stay after a tap | Hover styles only for a mouse | `components/paths/roles.css`, `components/ui/choice.css` |

## Measured after the fixes

- Phone and tablet: nothing scrolls sideways by accident, no control under 32 px, no page error. The agent's field stays visible with the keyboard open.
- 13 pages at 390, 768 and 1280 px, light and dark: accessibility 78/78, overflow 78/78, tap size 78/78, one main button 78/78.
- Over our own limits: controls on the agent page (21, limit 15), words in one story card (86, limit 60), and one full card on the first screen of offers, events and stories (goal 2).

## Still open

- Stories and Companies are about 10 phone screens long, Live offers about 9.
- On the roadmap map, each box's spoken name differs slightly from its short visible name.
- The add-offer form missed the title and company in the student's made-up text. The AI was off locally, so check it on the live site.

## Not tested

A real iPhone or Android phone, Safari, a real AI answer, the live site, and the same goals with a new simulated student after the fixes.
