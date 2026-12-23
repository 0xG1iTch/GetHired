# Tailored openings and companies

**Status: proposed by Aymane on 23 Dec, built on this branch.** Final when Mohamed approves the pull request.

Only what fits before the submission (Thu 12:00). No dropped or later item from `docs/implementation-plan.md` comes back, the weights stay the same, and `lib/contracts.ts` is unchanged.

## 1. Say why a role fits

`matchJob` already returned the skills a student can show and the ones missing. The job list now shows them, with the company name and how close the role is to the chosen path.

## 2. Say what to do next

"Your best next step" scores the same jobs again with one more confirmed skill and keeps the three that lift the student's five best openings most. It is the ranking formula itself, so the advice can't disagree with the list. No model is involved.

It also fills the gap we measured: project evidence is 25 of the 100 points, and it only counts tasks such as `api-endpoints` that the student has confirmed. The advice names those tasks too.

## 3. Companies, sorted for the student

One entry per company with an opening for the student, in the order of the job list: best role, why it fits, what is missing, the 1337 number, other open roles. Facts, no rating (PROD-11). Stories come with Y4 and Y5.

## 4. A catalogue in every new database

`supabase/migrations/20261223120000_demo_catalogue.sql` loads the 14 fictional jobs, their three companies and the demo source. Without it a signed-in student sees an empty list.

## 5. Left out

- Preferred skills in the score: tried on the catalogue, two jobs tied at 51.7 became tied at 55. It didn't separate them.
- Languages and internship length: they need new fields, a migration and a form.
- Contact requests: the plan has them as "later". Connects: the plan dropped credits.
