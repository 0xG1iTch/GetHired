# Three-minute demo (Y8)

One student goes from "which job fits me?" to a tracked application, on the real app and in the order a student uses it. The same seven screens are on the landing page, behind **See the real app**.

## Once, before the first rehearsal

Use the **demo account** (Aymane's, already in `ai_testers`), never a personal one:

1. **Projects & skills:** import two or three projects. Leave one card not confirmed, so the demo can confirm it. Leave SQL out of every card: it is the gap the demo shows.
2. **Settings → Career preferences:** Backend developer, internship.
3. **My CV:** paste a fictional CV, with no real phone number or address.
4. **Student stories:** check that at least one story shows. Our form stories are always there.

## Before every run

1. Run `scripts/demo-reset.sql` in the Supabase SQL editor. It only removes demo records at fictional companies. Stop tracking the real offer you used last time by hand.
2. Open the live site signed in, at 100% zoom, with the career agent closed.
3. Open **Live offers** and choose the offer you will use. Write down its company, its score and the skill it misses.
4. Ask the career agent one question, to be sure the AI answers.

## The three minutes

| Time | Do | Say |
|---|---|---|
| 0:00 | Landing page, first screen | We asked 14 students. 5 of the 10 who applied got no real reply. They apply without knowing which job they fit, or what others learned there. |
| 0:15 | **Projects & skills**: open the card you left, untick one skill, confirm | The app finds skills in my 42 and GitHub projects. I confirm the ones I really used. Nothing counts before that. |
| 0:35 | **Live offers**: scroll the first three | These are real offers in Morocco, from employers' own pages. The best fit comes first. The score is a formula, not AI, so I can check it. |
| 0:50 | Open your offer, **Your fit** | I show these skills and I miss this one. The app tells me how much it would add. Fit is not a chance of being hired. |
| 1:05 | **Career roadmap → Learn** | One skill at a time, with a course and a real project to build. |
| 1:20 | Back to the offer, **Prepare**, then **Make it personal with AI** | The AI writes one exercise from my own projects and this offer. It names its sources. |
| 1:45 | **Career agent**: "What did students say about interviews?" | It searches the stories by meaning, so the words don't have to match, and links each one. It can read, but it can't apply, publish or change anything. |
| 2:05 | **My CV → 3 Send** | My CV, in the best order for this role, on one page. The file stays in my browser, and the CV never goes to the AI. |
| 2:20 | On the offer, **Track it → Track this offer**, then **Applications** | Now it's in my list, with a day to come back to it. |
| 2:35 | Phone: Claude with the GetHired connector, paste a job, "preview only" | We add offers from our phones. The connector checks the company, the city and duplicates first, and every change can be undone. |
| 2:50 | Stop on **Student stories** | When I get my internship, my story helps the next student. I choose if it is private, counted or shared. |

Not enough time? Leave out the roadmap and the connector first.

## If they ask how student history changes the order

Open **Live offers → Demo listings**. Everything there is fictional and says so. A company where at least 3 students started work moves ahead of a company with almost the same score, inside a band of 5 points. The score itself never changes. `tests/a2-ranking.test.ts` holds the example: Cedar Tech has 71.7, Atlas Labs has 70, and a third student at Atlas puts it first.

## If something fails

| Problem | Do |
|---|---|
| The AI is slow or down | The standard exercise is already on the page. Choose **Guided steps** above the question box in the career agent, then click a step |
| The site or wifi is down | Play the backup video |
| A real offer closed or its score changed | Open the first offer on the list. Read the numbers from the screen, never from memory |

**Backup video:** record one clean run after the design pass, so it matches the final screens. Keep the file on the laptop and on a phone.

## Numbers we can say

From our student form, 14 answers on 23 December. The app shows them in **Student stories**.

| Number | Use it for |
|---|---|
| 5 of the 10 who applied got no real reply | The problem |
| 5 of 12 sent more than 50 applications | The problem |
| 10 of 13 want to know what interviews really ask, or how other students got in | Why stories matter |
| 7 of 10 say nobody asked about a diploma | Why a degree line never hides an offer |
| 4 of the 7 who worked somewhere say they got it by how they explained their work | Why we ask for proof, and prepare the student to explain it |

## Never say

- That Atlas Labs, Cedar Tech, North Stack, their counts or the demo story are real.
- That we work with the real companies we list. We only read their public pages.
- That the 42 network has live offers, or that the app predicts hiring.
- A number of users or a student quote without its source. Say "14 students answered our form on 23 December", and quote only the 11 who allowed it.
- That the 14 answers stand for all of 1337. They are one evening of answers from our own groups.
