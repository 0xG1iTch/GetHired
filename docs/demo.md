# Three-minute demo (Y8)

One student sees which role fits their projects, and one new contribution changes the ranking while every fit score stays the same. Everything at Atlas Labs, Cedar Tech and North Stack is fictional and labelled so on screen.

## Once, before the first rehearsal

**Demo account** (Aymane's, already in `ai_testers`):

1. **Projects & skills:** on the **ft_transcendence** card, leave only Docker and HTTP ticked, tick REST API, then press **Confirm 3 skills**. Don't press **Yes, confirm all**, and leave SQL out: it is the gap the demo shows. If you already confirmed other skills, untick them and press **Save changes**.
2. **Career paths:** Backend engineering, internship, city Rabat only, start 10 Feb 2027, remote off, no minimum pay.

**Mohamed's account:** in **My experiences**, add Atlas Labs as "applied", Backend, internship. Write a fictional story with the topic "SQL joins" and send it. Aymane publishes it from **Review**.

Then run `scripts/demo-reset.sql` in the Supabase SQL editor. It should answer `Ready.`

**Check:** **Live offers → Demo listings** lists Cedar Tech first (63.3), then Atlas Labs (61.7). If the numbers differ, a skill or a preference above is different.

## Before every run

1. Run `scripts/demo-reset.sql` again. It only removes demo records at fictional companies.
2. Open the live site signed in, at 100% zoom, with the career agent closed.
3. Open **My experiences → Add an experience** in a second tab.

## The three minutes

| Time | Do | Say |
|---|---|---|
| 0:00 | Stay on the first screen | Students at 1337 finish real projects and still don't know which job they fit. What others learned at each company stays in private chats. |
| 0:20 | **Projects & skills**, show the ft_transcendence card, then the suggestions on another card | The app finds the skills in 42 projects and GitHub code. The student only confirms, and nothing counts before that. |
| 0:45 | **Live offers**, then its **Demo listings** tab | These offers are real, from the employers' own pages. For the ranking I use demo companies, because real ones have no student counts yet. Cedar Tech leads with 63.3. Atlas Labs is just behind with 61.7. Fit is not a chance of being hired. |
| 1:10 | Second tab: add Atlas Labs, worked there, Backend, this year. Save, then **Count me** | I choose to be counted. It is off by default, and a count only shows from 3 people. |
| 1:35 | Refresh **Demo listings** | Atlas is first now, because 3 students worked there. Both fit scores are the same as before. |
| 1:55 | Open Atlas **Backend intern** | The left-out skill is SQL. Another student was asked about SQL joins. Their story has no name and was reviewed first. |
| 2:15 | **Make it personal with AI** | The AI writes one exercise from my own work, the listing and that story, and links its source. |
| 2:35 | Go back to **Demo listings**, open the career agent: "Compare the first two roles" | It reads the same list. It can't apply, publish or change anything. |
| 2:50 | Stop | Every student who shares helps the next one. |

## If something fails

| Problem | Do |
|---|---|
| The AI is slow or down | The standard exercise is already on the page. Tick "Use guided steps without AI" in the career agent |
| The site or wifi is down | Play the backup video |
| The order is wrong | Skip the numbers and show the count line on both companies |

**Backup video:** record one clean run after the design pass, so it matches the final screens. Keep the file on the laptop and on a phone.

## Never say

- That Atlas Labs, Cedar Tech, North Stack, their counts or the demo story are real.
- That we work with the real companies we list. We only read their public pages.
- That the 42 network has live offers, or that the app predicts hiring.
- A number of users or a student quote without its source. Form answers count only for people who allowed quotes.
