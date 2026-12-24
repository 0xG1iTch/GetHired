# Plan: CV check, tailoring and messages

Status: **built on 24 December 2026**, except AI rewriting and a Word export. Asked for by Aymane, who also moved it before the submission (PLAN-E7).

Where it is: `lib/cv.ts` (reading), `lib/cv-check.ts` (score), `lib/cv-tailor.ts` (order and suggestions), `lib/messages.ts` (messages), `components/cv/` (page and file reader), `services/cv.ts` and the `cvs` table. Tests: `tests/cv.test.ts`.

## What the student gets

1. **Add my CV.** They choose a PDF or Word file. GetHired reads it into sections: contact, studies, experience, projects, skills, languages. It asks one question for each thing it can't find.
2. **CV check.** One circle with a percentage, then a short list of fixes. Each fix says how many points it adds.
3. **My master CV.** For the career path they chose, GetHired orders their real projects and lines by how well they prove that role's skills.
4. **Tailor to this offer.** On an offer: the CV with the right projects first and the offer's own words where they are true. Every change shows before and after, and the student accepts or refuses it.
5. **Messages for this company.** On every company page, with or without an open offer, a set of ready messages in French and English. The student copies one or opens it in their own mailbox.

## Rules that don't move

- **Nothing invented.** A tailored line comes from the CV, a confirmed skill or a project. A new number, date, employer or skill is refused by code, not only by the prompt.
- **A skill read in a CV is only suggested.** It counts in scores after the student confirms it, like a skill found in a project.
- **The score is not a chance of being hired** (PROD-11, UX-21), and the page says so.
- **Private.** Only the student reads their CV (row-level security). It never reaches a reviewer. One button deletes everything.
- **The AI needs a separate yes.** Name, email, phone, address and links are taken out first. Reading and scoring work without AI.
- **Nothing is sent by GetHired.** No automatic applications, no mass sending.

## The score

There is no official ATS score: each company uses its own software. We check what we can prove, with fixed rules, so the same CV always gets the same score. The weights are a first proposal, to test on real student CVs before we show them.

| Part | Points | What it checks |
|---|---|---|
| Readable by a machine | 25 | Text can be selected, columns read in the right order, known section titles, dates in one format |
| Complete | 20 | Contact, studies, projects or experience, skills, languages |
| Proof | 25 | Lines that name what was built, with what, and a result |
| Match | 30 | Skills of the chosen role, or of the offer, that the CV shows |

### Where the rules come from
Checks that at least three of these guides share: results with numbers, action verbs, the offer's own keywords, no clichés, complete contact details, dates in one format, a layout a machine can read, one page for a student. Read on 24 December 2026:
- [Rezi, the score explained](https://www.rezi.ai/rezi-docs/the-rezi-score-explained)
- [Resume Worded, score guide](https://resumeworded.com/score-guide) and [how its score is calculated](https://help.resumeworded.com/article/33-how-is-my-score-calculated)
- [Enhancv, resume checker](https://enhancv.com/resources/resume-checker/)
- [Jobscan tutorial](https://www.jobscan.co/jobscan-tutorial)
- [Harvard, create a strong resume](https://careerservices.fas.harvard.edu/resources/create-a-strong-resume)

The weights are ours. No recruiter's tool publishes its formula, so the score says how well the CV follows these rules, never a chance of being hired.

## Jobs in the CV
`lib/cv-jobs.ts` finds the internships, PFE, freelance work and jobs since 2018. They fill the experience form or a story (UX-75). Skills of hired students come from `hired_skills` in the database: a separate yes, 3 people for each skill, last 3 years.

## Messages

Seven situations, each in French and English, in a short and a longer version:

| Situation | Needs an offer? |
|---|---|
| Apply to an offer by email | Yes |
| Write to a company with no open offer | No |
| Ask someone from the same school how they got in | No |
| Ask to be referred | Yes |
| Follow up after no answer | Yes |
| Thank them after an interview | Yes |
| Reply after a refusal and stay in touch | Yes |

Each message uses the student's two best projects for that company, what the company asks for lately, and its public facts. A check runs before copying: no empty bracket, one clear question, one proof, short enough. The student can pick several offers and get one message for each, then sends each one.

## Build order

Each step is useful alone and ships in its own pull request.

| Step | Reuse | New |
|---|---|---|
| 1. Read the CV | `skillsIn`, `AskCard`, the missing-details check in `lib/note.ts` | File reader in the browser, `cvs` table with sections |
| 2. CV check | `ScoreRing`, `FitBreakdown` layout | `lib/cv-check.ts`, plain rules and tests |
| 3. Messages | `letter`, `mailApps`, `ReachOut`, `roleProof` | The seven templates and their check |
| 4. Master CV | `nextSkills`, role skills, project evidence | Ordering rules, print and Word export |
| 5. Tailor to an offer | `services/read-listing.ts` (the AI proposes, code verifies) | Before and after view, refusal of new facts |

Messages come before the master CV because they also help students who have no CV here.

Library added: `pdfjs-dist` (Apache-2.0), loaded only when a student picks a PDF, in its legacy build so browsers that aren't the newest can read it. Bullets drawn as shapes (Chrome, Google Docs) are read from their indent. Word files are opened with what the browser already has. A scanned PDF is read with `tesseract.js` (Apache-2.0), see [architecture](architecture.md).

## Done when

- Ten fictional CVs, French and English, one and two columns, give the expected sections.
- The same CV scores the same twice, and each fix raises the score by the points it promised.
- A tailored CV with an added fact is refused in a test.
- A test reads what is sent to the AI and finds no name, email, phone or address.
- Another student, a reviewer and a signed-out visitor can't read a CV.
- Every message opens without an empty bracket left in it.

## Decided

1. **The original file is not kept.** We store its text, in the student's private row.
2. **No AI in this version.** Reordering true lines needs none. AI rewriting would need its own consent.

## Not done yet

- Try it on ten real student CVs before trusting the weights of the score.
- AI rewriting of a line, with a separate yes and contact details removed.
- Word export. Printing or saving as PDF works today.
