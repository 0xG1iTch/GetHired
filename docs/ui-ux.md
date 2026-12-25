# From finishing 1337 to choosing the next move

## Screen sequence

| Screen | Student's question | Useful interaction | Recovery |
|---|---|---|---|
| Landing | Can my projects get me hired? | Follow one student's work through a real decision. Show the degree question before the call to action. | The same story makes sense without motion. |
| Sign-in and connections | What will you read? | Explain GitHub access and optional Intra linking before redirecting. | Return to settings after cancellation. Offer manual evidence. |
| Evidence review | What did I personally do? | Inspect a project, confirm a skill and correct a team attribution. Skip work history. | An empty profile prompts for one contribution. |
| Career direction | Where could I fit? | Compare supported directions and set location, availability and contract preferences. | Change direction without deleting projects. |
| Career Agent | What deserves my time today? | Show the most urgent action above the conversation. Let each short card explain the role, evidence and uncertainty. | Distinguish no close roles, insufficient evidence and a failed read. |
| Opportunity | Am I eligible? | Inspect the employer's words beside the relevant project and any publishable community signal. Open the original. | Offer a question if education or experience is ambiguous. |
| Preparation | What should I do about it? | Practise a missing skill, tailor a draft or track an application. | Preserve edits and show pending saves. |
| Return visit | What changed? | Prioritize an interview, follow-up, new evidence or another employer opportunity. | Keep closed applications out of fresh suggestions. |

## First search

Students can go directly from connections to the career guide. Collecting a past application or internship is optional. Start with a single contribution, then compare each direction against confirmed work and a next skill. Put the selected role and contract type before other options. Students can explicitly start with those settings or edit location, pay and dates before approval.

Keep the original study condition visible above the application controls. Show an enrolment or equivalence question when the wording supports one. Missing details never establish that a diploma is unnecessary.

## Workspace layout

Use the available height for the conversation. Keep the input reachable. Wide screens can show mission context alongside the thread. On narrow screens keep the action, reason and source in reading order and collapse secondary context. Use [Swiss visual rules](../DESIGN.md).

A card should read naturally aloud. Example with fictional data follows.

> **Investigate · Backend internship · Atlas Labs**
>
> You have a testing example from your API project. The advert asks for Bac+5. We have no confirmation that project-based training qualifies.
>
> **Review wording** · **Draft a question**

The role opens its source or detail. Follow-up controls need independent keyboard targets. A request for reasoning should refer to the prior card without repeating the results.

## Supporting screens

Exploration is available for students who want to compare the wider market. The 42 tab explains its separate authorization. Community stories add context only with consent. Settings holds profile and account controls. A CV starts from the selected role. Each supporting task should lead back to a decision.

## Loading

Show the GetHired wordmark, a route label and a single orange rule in the current theme. Keep the line still with reduced motion. Expose a reload action after eight seconds. Do not imply a measured completion percentage.

## Review before shipping

Check keyboard focus, dark mode, reduced motion, 320px width, long French titles, an unknown degree condition and an offline save. Verify pending and confirmed states are distinguishable without color. Use the [historical usability report](ux/2026-12-24/report.md) for regression cases.

## Personal plan (UX-100)

Each role page opens on **My plan**. The student picks one of their own projects and, if they want, says what they would like to work on. The AI MUST extend that project and MUST NOT propose a new one. It gets the project's file list and README, confirmed skills only, the skills offers ask for and our sourced market facts. Skill names, offer counts and learning links MUST come from our data, never from the model. A plan uses one AI question, stays in the student's browser and goes away when they sign out. Without AI, **What to add** still works (ARCH-25).

## Recruiter words for a project (UX-101)

In My CV, under Fix, the student chooses one project and says what they built in it. The AI reads that project's files, the confirmed skills and the answer, then writes the CV lines, a 15 second pitch and the meaning of terms a recruiter may not know. The CV itself is never sent. A number the project doesn't contain becomes a [number] blank, and the lines can't be saved while a blank is open. The student edits, then replaces the old lines or adds the project. Without the AI, the fixed rules of the page still work.

"What hiring software finds" lists the skills the target asks for in three groups: the CV says it, the student proved it and doesn't say it, and not proven yet.

## Project status (UX-102)

In Projects & skills, a student says what they are working on: a project they have or a new one, one line on its idea, and Planning, Working on it or Finished. A finished project gives the next step: put it on GitHub so we can read it, or confirm its skills, then write it for the CV. Everything is private until the student opens their public profile and ticks My projects. Then others see only the projects with a status, with their confirmed skills and GitHub link.

## Offer filters and dropdowns (UX-103)

Opportunities has a search, Field, Date posted and Sort by (Recommended, Newest first, Best fit only). Each choice shows how many offers it leaves. What is on shows as a tag the student can remove, with Clear all when there are several. Filters live in the address, so Back and shared links keep them. Career preferences and study conditions work as before. Every dropdown shares one style where the browser allows it.

## Adaptive coding practice (UX-104)

In Career roadmap, Coding tests, a student marks each pattern New, Shaky or Solid. The page says what to practise next and why. A pattern comes after the ones it builds on until those are solid. A Shaky one comes back after 3 days, or after 1 day in the last week before an interview. A Solid one goes to the end. The chosen role moves a few patterns forward: this is our own suggestion, never an employer's list. With an interview date, the page says which patterns may not fit at one problem a day. The rules are fixed and use no AI (`lib/practice.ts`). Every pattern, problem and link stays on the page in one place, so nothing moves while the student marks. Marks and the date stay in the browser, and signing out clears them.

## One list of stories (UX-106)

Student stories is one list, with no section per source and no survey totals. Each row carries exactly one origin label: **Student story** (its author published it here), **Team story**, **Student form** (SRC-54) or **Demo**. Demo rows come last and say inside that they are made up. The list MUST NOT show how many stories come from each source.

One bar works like the one on Opportunities (UX-103): a search over company, role and story text, then About, Field, From and Sort by (Students first, Newest first, Company A to Z). What is on shows as a tag the student can remove. The choices live in the address. A story without a field shows only when no Field is chosen, and one without a year comes after the dated ones in Newest first. Demo rows stay last in every order.

## A CV starts with who it is for (UX-107)

My CV first asks who the CV is for: an offer, a company with or without an open offer, or a kind of work, with one search over the three. Nothing is scored before that choice. A link from an offer or a company makes the choice, and the address keeps it. Then the page shows what the target asks for. A student with no CV starts from their confirmed projects and skills, the closest to the target first, or adds a file. The first version MUST hold only confirmed facts: it names the skills a project shows and never says what the student did in it. The student writes that in Fix.

## Motion (UX-108)

An animation MUST end or stop off screen. The only endless one is the loading line. Every `@keyframes` name is used once in the app, because a second one with the same name replaces the first.

## The map of offers (UX-97)

The map of live offers by city is the Where part of Job market and appears nowhere else. `/opportunities/map` leads to it. The map also lists each city with its number of offers, so Job market has no separate Cities chart.

## Research on the market (UX-105)

Job market and My CV show what published studies say about jobs and skills in Morocco, apart from what we count in our offers. Each item MUST show its source, its publication month and the period of its data when known, and a goal MUST NOT read as a result. My CV shows at most two, the ones that name a skill of the target first, and lists each skill of the target with what the CV says and how many recent offers in Morocco ask for it. The numbers, news and resources are stored in `research` and change only through the admin connector, which logs each change and can undo it. The first ones come with the migration. If they can't be read, the rest of the page still works.

## On a phone, the chat is always there (UX-110)

The Career agent page MUST keep its input on screen in every state: while a new student sets up their search, while they edit it, and while they read My plan. The setup is part of the conversation. A question asked from My plan brings the messages back.

When a phone keyboard opens, only the conversation and the input stay, in the space that is left. On every other page, one button at the bottom of the screen opens the agent.

The assistant suggests the next step from what the student really has, and its questions fit the page they are on. Both work without AI (ARCH-25). An offer comes before the explanation of how it was chosen.

Every page MUST work from 320 px wide: no word is cut in a tab, a filter or a list, two filters fit on a row, and the map of roles slides sideways with the selected role in the middle instead of disappearing.

The answer to "What should I learn next?" names one skill first, then one week of work and the offers that ask for it. A result with a score of 0 reads "No match yet".

## Job market in four parts (UX-111)

Job market opens with the skill to prove next and four numbers. Then it has four parts, one at a time: Skills (with the kinds of work), Where (the map), Trends (new offers and what moved) and Research. A link to something inside a part opens that part.
