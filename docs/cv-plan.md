# Plan: CV check, tailoring and messages

Status: **planned, not built.** It starts after the submission (PLAN-E7). Asked for by Aymane on 24 December 2026.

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

Libraries to check before installing (license and size, ARCH-06): `pdfjs-dist` to read PDF, `mammoth` to read Word, `docx` to write Word.

## Done when

- Ten fictional CVs, French and English, one and two columns, give the expected sections.
- The same CV scores the same twice, and each fix raises the score by the points it promised.
- A tailored CV with an added fact is refused in a test.
- A test reads what is sent to the AI and finds no name, email, phone or address.
- Another student, a reviewer and a signed-out visitor can't read a CV.
- Every message opens without an empty bracket left in it.

## To decide

1. **Keep the original file?** Proposal: no. We keep the text in sections and the student keeps the file.
2. **Let the AI rewrite lines?** Proposal: yes, with a separate yes from the student and contact details removed.
3. **Who builds what?** Shared shapes in `lib/contracts.ts` need Mohamed's approval first.
