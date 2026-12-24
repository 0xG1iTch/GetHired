# GetHired UI and UX specification (normative)

[Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [Build plan](implementation-plan.md)

**Status** — intended MVP experience. Names, employers and numbers are fictional unless connected to a real source.
**Conventions** — [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) keywords apply. Requirement IDs use the prefix `UX`. Data shapes and component props are in [contracts](contracts.md).
**Accessibility baseline** — [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA and [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) patterns are REQUIRED, not optional.

---

## 1. Application structure and navigation (normative)

**Agent home** is the first signed-in destination after setup. Workspace contains Career agent, Career roadmap and Applications. Explore contains Live offers, Companies, Student stories and Events. Review remains reviewer-only.

**Career roadmap** (`/roadmap`) shows where the application takes a student: five steps from confirmed skills to a first job, each with its saved state and a link; the map of roles; the weekly practice steps; what the market asks for; and every role. A step is done only from data the student saved (UX-06). Old `/paths`, `/plan` and `/settings/career/<role>` links redirect there.

**Settings** has seven deep-linked sections. General (`/settings`) includes appearance and sign-out. My profile, Projects & skills, Career preferences, My experiences, Connected accounts and Privacy & data use `/settings/profile`, `/settings/projects`, `/settings/career`, `/settings/experiences`, `/settings/connections` and `/settings/privacy`. The page finder searches them individually. Keep /connections for onboarding (Y2, UX-41) and the toolbar theme shortcut. Career map responses include an interactive map and direct role links. The optional degree is private and has no ranking effect (PROD-14).

| ID | Requirement |
|---|---|
| UX-01 | Returning students MUST see their current mission and one recommended next move, which names several offers when several fit, before typing. Incomplete setup MUST resume at the next useful step. Contributors can go directly to a company and share without a search. |
| UX-02 | The home MUST show the briefing and conversation in the main content area. On desktop use a secondary column for mission and progress. On mobile stack a compact mission summary, next action, cards and composer. Other pages MAY open the same agent in a contextual dialog. |
| UX-03 | Opening or closing chat MUST preserve filters, scroll position, selected records and unsaved edits. |
| UX-04 | A visible context chip MUST identify the selected role or company. |
| UX-05 | Chat MUST support suggested actions and free text. |
| UX-06 | Progress text such as "Checked 12 listings" MUST be shown only when the operation actually reported that result. Placeholder counts MUST NOT be invented. |
| UX-07 | Every core task (register, connect, browse, search, edit profile, contribute, withdraw) MUST be usable with chat closed. |
| UX-08 | Destructive or publishing actions MUST be reachable only from the user's own controls or an explicit confirmation card, never from a link in generated text. |

---

## 2. Screen contracts (normative)

| Screen | Required content | Primary action | Agent role | Empty or failure state |
|---|---|---|---|---|
| Registration | GitHub sign-in, subsequent optional Intra connection, explanation of what the student will discover | Continue with provider | Brief introduction only; no compulsory conversation | Provider unavailable → show retry |
| Connections | Independent Intra and GitHub status, selected repositories, retry, continue | Retry or continue | Explain why an import needs clarification | Failed source keeps the other source; reconnect |
| Early experience | Worked or interned, applied or interviewed, no experience, skip | Save quick record or continue | Help choose company and field | Skip leads to the same profile screen |
| Profile review | Imported projects, possible skills, evidence locations, contribution confirmation | Confirm or remove each contribution | Ask focused questions about uncertain ownership | No public repositories → manual entry labeled student-reported |
| Career roadmap: map and roles | All 23 roles on a map and in a list: what the work is, a score, the projects that show it, the next skill and why it comes first, where to learn it, how to get in, the roles close to it | Choose a role as the path, or ask the agent about it | Explain a role in plain words and how to move to a close one | No confirmed skill → every role still listed, with the first skill to add |
| Search preferences | Role type, field, location, start period, compensation, acceptable unknowns | Save preferences | Turn natural language into a proposed editable search | Unknowns shown as filters, not hidden |
| Mission review | Path, engagement, cities, remote preference, availability, pay and unknowns | Confirm mission or edit | Explain path evidence | Cancel keeps prior settings |
| Agent home | Mission, freshness, one next action, the ranked offers with their score, composer | Investigate, prepare or follow up | Choose a first action from current state | Retry and guided controls |
| Applications | Stage, next step and follow-up date | Record outcome | Suggest preparation or follow-up | Inaccessible listing retains private stage only |
| Career roadmap: what to learn next | Priority skill and practice steps linked to roles | Confirm new evidence | Explain why this skill matters | Offer profile review |
| Opportunities | Source filters **42 Network**, **Morocco**; source, location, freshness and explanation on cards | Open role | Search, filter and explain ordering | No matches → show which filters excluded roles and propose specific changes |
| Role details | **Employer asks**, **You can show**, **Others encountered** | Open original offer; ask for preparation | Suggest one next action for this exact role | No story → listing-based advice, clearly labeled |
| Company | What it does, **1337 at this company** first (count, stories, how to reach someone), what its latest offers ask for, current openings | Read a story, open a role or write to an alumni | Retrieve relevant accounts and cite them | Limited shared history; no current roles |
| Events | Hackathons, contests, conferences and workshops, sorted by the student's interests, each with its date, place and last day to register | Register on the organizer's page, or add an event | None | No event for these interests → show all. An unannounced date is said, never guessed |
| Experience editor | Private draft, sharing choices, preview, submit, withdraw, delete | Preview then submit or save privately | Optional help clarifying wording without inventing events | Withdrawn → confirmation and optional retained private record |

| ID | Requirement |
|---|---|
| UX-09 | Field and skill IDs shown to the student MUST match the shared vocabulary. A screen MUST NOT invent a field label that differs from the career catalogue. |
| UX-10 | The company page MUST distinguish interview-only accounts from reports of started work with text and structure, not color alone. |
| UX-11 | Public stories MUST show role, field, broad date (year) and a self-reported label. They MUST NOT show contributor identity or contact details. |
| UX-60 | Every company and event MUST show a picture: its logo, or a pattern drawn from its name. A drawn pattern MUST NOT look like a real logo. |
| UX-61 | An offer that takes applications by email MUST show the address, a ready subject and letter, and what to attach. The app MUST NOT send anything. |
| UX-62 | Text that isn't one job offer MUST be named (an event, a list, several roles, a post) and the student MUST get the next step, not an empty form. |
| UX-12 | Company history MUST be shown only at field level where publishable. "Limited shared history" MUST replace a hidden count, never "0". |

---

## 3. Onboarding and early experience (normative)

The early question runs while profile imports continue. It MUST stay short enough to finish in under one minute.

| Choice | Asks for now | Can contribute |
|---|---|---|
| I work or worked there | Company, role, field, internship or job, approximate start year, current or former | Placement in that field, only with aggregate consent |
| I applied or interviewed | Company, target role, field, year, furthest stage and outcome | Application route and interview evidence only; never a placement |
| I have no experience yet | Nothing further | Continue immediately |
| Skip for now | Nothing further | Offer **Add experience** later in the profile |

| ID | Requirement |
|---|---|
| UX-13 | The early question MUST save progress so a student can leave and continue later. Skipping MUST lead to the same profile and discovery screens (PROD-01). |
| UX-14 | My experiences MUST hold only places where the student worked. A place where they applied or interviewed belongs to its story, which asks how it ended and nothing else about the application. |
| UX-15 | Imported skills MUST stay provisional until the student confirms the underlying contribution. Each claim MUST be removable, and the next recommendation MUST reflect the removal immediately. |
| UX-16 | "Only someone who confirms starting work counts" MUST be implemented as an explicit confirmation control. Choosing an outcome or leaving the screen MUST NOT imply it. |
| UX-17 | Company normalization MUST ask the student to confirm the canonical company and field. A "new company" suggestion MUST be allowed when no name fits. Ambiguous names MUST be held out of shared counts (ARCH-E6). |

---

### First visit and return visits

After project review, show the evidence behind each direction. Ask one question if the evidence is thin. Present an editable mission with **Start my search** and **Go back**. Keep manual browsing available. A skill goal belongs to Action plan and can be changed without changing the search.

On return, show **Prepare for interview**, **Review follow-up**, **Investigate role** or **Review a gap** according to the [decision order](agent-workflows.md). Each action opens a card with a source and a direct control. Preserve the displayed list when opening details and coming back. Label an explicit refresh **Check current matches**. Show an unavailable state separately from an empty result.

For a role, quote the employer’s study wording on its page, apart from the technical fit, with a question the student can send. It never hides or lowers a role. When the listing asks for more years of experience than the student has, say so beside the score.

## 4. Opportunity details (normative)

Opening a role MUST preserve the shortlist position. The role shows three visually distinct sections with source labels:

- **Employer asks** — current requirements, responsibilities, education wording, application details and source date.
- **You can show** — confirmed personal work mapped to those requirements. Unsupported skills stay visible as unknown or gaps.
- **Others encountered** — comparable interview or work experiences with role, broad date and source account.

| ID | Requirement |
|---|---|
| UX-18 | The action button MUST use the destination required by the source and say **Open original offer** or **Apply on source**. |
| UX-19 | Clicking the offer link MUST NOT record an application as submitted or change any experience record (PROD-07). |
| UX-20 | When company history affects ordering, the role card MUST say so. **Sort by fit only** MUST remove that influence and reorder the list. |
| UX-21 | A fit score MUST NOT be presented as a hiring probability. Missing mandatory skills MUST remain visible even on a high-scoring role. |
| UX-22 | A study condition MUST be quoted word for word on the role page, and MUST NOT hide the role or lower its score. A score capped by experience MUST say how many years the listing asks for and how many we count. |
| UX-23 | A listing that names no required skills MUST show "Not scored" and "Insufficient detail" outside the scored list, even when it describes tasks. A score made without a career path MUST be labelled provisional. No fit or role score is above 95, and the page MUST say what would raise it. |
| UX-64 | Every fit and role score MUST look the same: one circle with one whole percentage. What the score is made of, and its exact value, MUST stay behind **What makes this score**. A circle MUST carry its label and number as text (UX-41), and the offer page MUST say it is not a chance of being hired (UX-21). |
| UX-23a | A student MUST be able to add an offer from its link and text. The AI only fills in the form; the student checks every field and the company before saving. **Save for me only** and **Share with 1337 students** MUST be separate buttons, and the page MUST show whether the offer is private, waiting, shared or refused, with the reason. Skills can be picked, found in the text or typed when we don't have them yet. A reviewer can publish at once from the same form. The offer and event forms MUST also take a screenshot, chosen or pasted in the text box: it is read on the device, never uploaded, and its text goes in the same box for the student to check. |
| UX-23c | A student MUST be able to add a company we don't list. Only the student sees it until a reviewer checks its name and facts, joins it to one we have, or refuses it with a reason the student reads. |
| UX-23b | A slow page MUST show the loading route (five stops the student can open), offer a way out after 8 seconds, and keep the menu usable. |

---

## 5. Contribution states and sharing controls (normative)

| State | Contributor sees | Readers and agent see |
|---|---|---|
| Private draft | Editable record and sharing controls | Nothing |
| Submitted | In review, with withdraw action | Nothing until approved |
| Approved | Published revision and edit or withdraw actions | Only approved, redacted content |
| Edited | New revision awaiting review | Previous approved version, unless withdrawn or reported |
| Reported | Hidden pending review | Story unavailable |
| Withdrawn | Confirmation and optional retained private record | No story and no dependent preparation card |

| ID | Requirement |
|---|---|
| UX-24 | Private, add to anonymous totals, and publish a story MUST be separate controls. Aggregate consent MUST be an independent checkbox, usable without publishing a story. |
| UX-25 | A story MUST be one text, sent as typed, with a note next to it that readers see exactly this text (ARCH-57). The contributor MUST say who it is about (**me**, **a friend**, **I heard it**) and choose if students can contact them (their 42 login) or stay anonymous, with nothing chosen for them. They MUST be able to hide the login later without a new review. A second-hand story MUST say so to readers and reviewers, MUST NOT count, and MUST NOT feed the agent or the practice tips. |
| UX-26 | Revoking aggregate consent and withdrawing a story MUST be separate actions. **Delete experience** MUST remove both permissions and the record (ARCH-53). |
| UX-65 | There MUST be one form to tell something about a company, reached from everywhere as **Tell a story**. It asks one thing first: **I worked there**, **I applied or interviewed**, **A friend told me** or **I heard it**. It ends with who can read it: **Only me**, **Students, without my name** or **Students, with my name**, with nothing chosen. **Only me** MUST NOT reach a reviewer, a reader or the AI, and MUST NOT count. Plain rules in the browser MAY ask one question at a time about what the text leaves out, each with **Skip**. |
| UX-27 | After a contribution is saved, the UI MUST state that a small group may remain undisclosed. |
| UX-28 | Reporting a story MUST be available to any signed-in reader from the story. After a report, the reader sees the story as unavailable pending review. |
| UX-29 | Editing MUST explain that the current approved version stays visible until reviewers approve the new one. |
| UX-30 | Withdrawal MUST confirm that the story and any preparation card that used it disappear immediately. |

---

## 6. Agent interaction (normative)

For "Find me an internship and help me prepare", the agent shows a shortlist, opens the chosen role, retrieves relevant company accounts and offers one practice task. For "I didn't build that part", it shows a proposed profile correction for confirmation. For "Share this", it opens the publication preview with audience and approval controls.

| ID | Requirement |
|---|---|
| UX-31 | Clarifying questions MUST use compact choice cards with a free-text alternative. |
| UX-32 | A submitted answer MUST be marked and MUST NOT be sent twice. Double click or retry MUST NOT duplicate the message. |
| UX-33 | Tool errors MUST show a retry action and preserve the last valid view. |
| UX-34 | Background updates MUST NOT take focus from a draft or replace it (ARCH-67). |
| UX-35 | Chat MUST resolve "the second one" against the shortlist the student saw, even if data changed since. Ambiguous references MUST trigger a question (ARCH-30). |
| UX-36 | The agent MUST propose mutations only as a confirmation card with a summary the student can accept or cancel. Accepting MUST call the authenticated action; cancelling MUST change nothing. |
| UX-37 | The agent MUST NOT claim a task is done unless the matching tool result succeeded. Failed steps MUST stay visible. |
| UX-38 | Agent text MUST NOT be rendered as HTML. Responses MUST render through the registered components in [contracts](contracts.md#8-ui-and-component-contracts-owner-d-data-from-all-owners). |

---

## 7. Accessibility and responsive requirements (normative)

| ID | Requirement |
|---|---|
| UX-39 | Every interactive element MUST be a semantic control with an accessible name and visible keyboard focus. Keyboard navigation MUST reach every core task. |
| UX-40 | Closing a panel or dialog MUST restore focus to the element that opened it. |
| UX-41 | Color MUST NOT be the only carrier of meaning. State labels (mandatory, needs confirmation, unavailable, approved) MUST include text. |
| UX-42 | Text and control contrast MUST meet WCAG 2.2 AA. Touch targets MUST meet the minimum size in WCAG 2.2. |
| UX-66 | A colour MUST mean the same on every page: orange acts, blue is a link, green is what the student has, amber is what is missing. The tokens are `--hot`, `--link`, `--have` and `--miss` in `app/globals.css`. |
| UX-67 | A page opened from a list MUST keep **Back to …** in reach while the student scrolls. |
| UX-68 | A company's name SHOULD have its logo next to it (`lib/logos.ts`). Cards MUST NOT take the logo's colour: students read colour as meaning (UX-64). A neutral card, a border and space between cards keep them apart. |
| UX-69 | A student's public profile MUST be closed until they open it, and MUST show only the parts they ticked: 42 profile, LinkedIn, GitHub, website, what they look for, confirmed skills, stories under their name. **My profile** has two sides, **What I see** and **What students see**, and the second shows the same card others get. Contact links live on the profile, never on a story. A closed and an unknown profile MUST look the same. |
| UX-70 | **My CV** MUST read the file in the browser and never upload it. A scanned PDF is read as a picture (its first 3 pages): the student MUST be told that employers' software can't read a scan, and MUST check the text before it is saved. Its score MUST come from fixed rules, look at every section (contacts, summary, order, projects and jobs, skills, writing, fit for the target), name what each fix adds, and MUST NOT be presented as a hiring chance (UX-21). Tailoring MUST only reorder the student's own lines and offer facts they confirmed, accepted by hand, one by one or all at once, and each can be taken off again. The student chooses the target first: a tracked offer, a company or a role. A better line keeps their words and puts what only they know in [brackets]. A missing email, phone, LinkedIn or GitHub gets a box with an example inside, and an example MUST NOT end up in the CV. One link per site. A project from the profile goes last, and only with the student's line on what they built. No part of it reaches the AI. |
| UX-71 | Every company page MUST offer ready messages in French and English, with or without an open offer. Anything only the student knows stays in [brackets] and is listed. GetHired never sends a message. |
| UX-72 | A panel that scrolls MUST show where it ends: the messages, the box to type in and the header each have their own background, and only the messages scroll. |
| UX-73 | The chat panel MUST have three zones with their own tone: the header, the messages and the input. Only the messages scroll, and a guided question sits with the messages, never in the input. One scrollbar shows at a time: the panel's while the student uses the panel, the page's otherwise. |
| UX-74 | A job title that companies invent (MLOps, AIOps, forward deployed engineer) MUST be shown with one plain sentence and the one or two simple roles behind it, the same on the roadmap, the offers, the role pages and in the agent's answer. The student can also combine two roles. Names live in `lib/job-names.ts`. Role scores never change because of a name. |
| UX-75 | Jobs found in the CV MAY fill the experience and story forms. Uploading a CV saves its jobs in My experiences, private, with their months (Aymane's decision, 24 Dec). The upload box says so first. A company we don't know waits for the student's tap, and a planned job is never saved as work. Being counted and sharing a story stay two separate choices, off by default. Correcting the text never brings back a job the student removed. Using their skills for a company's page is its own consent, off by default: a skill shows only when at least 3 students hired there in the last 3 years confirmed it, without numbers or names. |
| UX-76 | When the app asks for data, the text MUST say what the student gets from it, and it MUST be true. Never ask for a favour, never promise something the app doesn't do, and say that skipping is fine. |
| UX-77 | A page about one thing (a company, an offer, a CV) MUST have a short head with one main action, then a few named parts, one visible at a time and always in the same order. Company: **Overview**, **Offers**, **Contact**, **Stories**. Offer: **Your fit**, **Apply**, **Prepare**, **Company**. CV: **1 Check**, **2 Fix**, **3 Send**. Career roadmap: **Map**, **Learn**, **Coding tests**, **Get hired**. Role: **Your level**, **What to add**, **Projects**, **Offers**. A link to something inside a hidden part MUST open that part. |
| UX-78 | What to learn MUST look like work a team does now, with something to measure at the end, and MUST name where each market claim comes from. Each skill has three steps: learn, practise, build. The roadmap MUST include practice for coding tests. Our suggestions MUST NOT be shown as an employer's requirement (UX-21). |
| UX-79 | The CV the app gives back MUST keep each project, job and hackathon whole, with its links, and look like a CV a recruiter expects: one column of real text, the name and the target role on top, dates on the right, skills by group, bullets that open with what they are about. The screen shows the whole A4 page at once, with a full size view, and prints the same. Text MAY shrink to 9pt to stay on one page; a longer CV says how many pages it takes and what to shorten. The student's own summary is never replaced. |
| UX-80 | On a touch screen, every field MUST use text of at least 16px (an iPhone zooms in on smaller text) and every control outside a sentence MUST be at least 32px high, 44px for buttons and menus. No page may scroll sideways at 360px, a row that does scroll sideways MUST fade at its edge, and a hover style MUST NOT stay after a tap. |
| UX-81 | The landing page MUST tell the app's own story in order, as one drawing the visitor walks through by scrolling: who you are, no reply, what the title means, what you have and miss, what to learn, who was there before, then a sent application. The visitor picks one of four people (needs an internship, internship ended, finished 1337, wants to change jobs), and the same offer follows them down the page. Each part names the feature that helps there. The drawing starts as a plan and is built as the folder reaches it, and every bit of scroll MUST move it. Orange marks the visitor's own work and what is missing. The example is labelled as fictional and gives no invented statistic, a score is never a chance of being hired, and with reduced motion or a short screen the same steps work with the buttons. |
| UX-82 | On the skills map, pointing at a role or reaching it with the keyboard MUST preview its links and fade the rest; a click keeps it. A light runs along the active links three times, then stops, and never with reduced motion. No link may run behind a role it doesn't join, and nothing on the page may move when the preview changes. |
| UX-83 | The box where a student writes to the agent MUST hold only the text, one neutral switch (AI or guided steps) and the send button. Orange stays for actions, so neither the switch nor the focus ring uses it. The warning about AI sits with the line that says what the answer is about. |
| UX-84 | Every ready message MUST suggest French or English and say why: the chosen offer's own words first, then the company's other offers here. Without evidence it says the choice is only our default. The student can always change it. |
| UX-85 | A list page MUST fit in about three phone screens (390 by 844) when it opens: the most useful items first, then one "Show N more" control. Search, filters and links to one item MUST reach everything, also what is folded. |
| UX-86 | A company page MUST help the student find a person there, best chance first: people they know, friends of friends, their school, people who do the work they want, recruiters. Each row has one reason and one link that opens LinkedIn in the student's own account. It says that LinkedIn makes the lists and that we never see who the student knows. GetHired MUST NOT fetch, read or store anything from LinkedIn for it. |
| UX-87 | The tour on the landing page MUST show the app's real screens in the order a student uses them: skills, offers, one offer, what to learn, interview practice, CV, applications. The student, offers and companies in it are fictional and labelled so, and phones get phone screens. It MUST NOT repeat another part of the landing page. |
| UX-88 | When a tracked application becomes Interview, Offer, Accepted, Rejected or Withdrawn, the tracker and its row in Applications MUST offer one tap, "Write down what they asked", unless the student already wrote about that company. It opens the story form with the company, field, type of work, role and result read from the student's own row, never from the address, and with "Only me" chosen. "Accepted" MUST NOT say that work started, and nobody is counted by it (UX-16). |
| UX-89 | The agent home and Applications MUST show what is new at the companies whose offers the student follows: a story approved, or an offer that went live, since they tracked the offer or last marked the news as seen. At most three lines, one for each company, with links and "Mark as seen", and nothing when there is nothing new. It works without AI, never enters a prompt, and shows no number, author or story of their own. Inside the app only. |
| UX-90 | A student with their own started work at a company MAY switch on "Students can ask me about this company". It is off by default, separate from being counted, from skills and from stories, and needs an open public profile. The text next to it MUST say exactly what shows: 42 login, field, type of work and a link to the public profile. The company page and its offers list these students. Closing the profile, unlinking 42, switching it off or deleting the experience removes them at once. The app has no private messages. |
| UX-91 | The company page has a last part, **Ask students**, with one section, "People and questions". A signed-in student asks a short question, and only a student with their own experience there (worked or applied) answers. A reviewer reads both first, never their own. Readers never see who asked; an answer shows a login only if its author chose it. The author can withdraw at any time, which erases the text, and one report hides it. The limit is 5 texts a day. These texts MUST NOT enter an AI prompt or the admin MCP. |
| UX-92 | A company page MAY show which skills hired students showed and refused applicants did not, only as skill names, and only when at least 3 different people are on each side. Applicants give their own yes for each refusal, separate from the one for hired students. A skill is also left out when 1 or 2 refused applicants do show it, so nobody can be found by subtraction. The page MUST say it is what a few students reported, not the reason for a refusal and not a chance of being hired. The database applies all of this; below the limit nothing shows. |
| UX-93 | Everything invented MUST carry the same small "Demo" mark, in a colour used for nothing else: companies, offers, students, stories and questions. Demo students exist only at the fictional companies, have no account, never enter a count, the ranking or an AI prompt, and their login has a dot, which no 42 login has. A reviewer switches all of it off and on again from the admin connector (`set_switch`, `demo`). The database applies the switch to companies, offers and stories, and it MUST NOT change anything real. |
| UX-94 | A story our team collected MUST carry the "Team story" label and say where it comes from: a friend who agreed to share it without their name, or a page its author published, with its link. It is written in our words, names nobody, and MUST NOT enter a count, the ranking or an AI prompt. A reviewer adds, corrects and hides it from the admin connector (`add_story`, `close`). |
| UX-95 | Use of the app is counted as daily totals only. The app MUST NOT save who, an address, a device or a word somebody typed: a search is saved as the skills, roles, cities and companies we know, or as "other". Reviewers' visits are left out, a browser that asks not to be tracked sends nothing, and companies, offers, searches, filters and preferences show only from 3 people. For what is opened or searched, that means 3 browsers on the same day: one student on 3 days, or with 3 searches, is never 3 people. |
| UX-100 | After its story, the landing page shows the map of Morocco: scrolling lights the net around the cities, then the links, in three steps (the problem, what we do, what you see). It shows no count, because a visitor is not signed in, and its bars are labelled as an example. With reduced motion everything is lit and all the text shows at once. |
| UX-101 | Reviewers read the use of the app at `/review/usage`, a tab of Review: people each day, what to improve next, pages, buttons, searches, companies, preferences, features and feedback. It uses the same service as the connector's `usage`, so the two never disagree, and the same rule of 3 people (UX-95). An empty chart says why it is empty. Anyone else gets "not found". |
| UX-99 | Job market counts the live offers each time it opens: skills, kinds of work, cities, internships and jobs, and new offers by day, week or month. After each check of the job sites the counts of the day are saved in `market_days`, so the page can say what moved. Before there is a saved day to compare with, it MUST say when the comparison starts and never show a made-up trend. No forecast. It says that offers closed before we knew them are missing. |
| UX-98 | A company page MAY show how many 1337 students worked there, the years and the type (intern or job). The number follows "Count me". Years and types are a separate yes, `history_consent`, off by default, and show as names only, each shared by at least 3 students. The total stays hidden while subtracting a visible field would leave 1 or 2 people. One button under the CV MAY give all of these yeses for the jobs it names, if its text says each one, and one tap MUST take them back. People who said yes to an older text are not moved over. "Best for you" on Companies follows the ranking of Live offers and says it is not a chance of being hired. |
| UX-97 | The map shows the same live offers as the list, by city. An offer that names no city is shown where its company is, else in Casablanca, and MUST say so. Each city on the drawing is also a button in a list. A plain wheel scrolls the page, and the map stands still for people who asked for less motion. It draws no border. |
| UX-96 | A student can send feedback, read what became of it and delete it. A reviewer reads and answers it without knowing who wrote it. |
| UX-43 | No required action MAY appear only on hover. |
| UX-44 | On a phone, switching between workspace and conversation MUST keep the selected item visible above the composer. |
| UX-45 | Streaming progress MUST be announced politely to screen readers (live region) or be reachable in order, without interrupting typing. |
| UX-46 | Layout MUST work at 200% zoom and narrow widths without horizontal scrolling of primary content. |
| UX-47 | Motion MUST respect `prefers-reduced-motion`. Custom animations are not part of the MVP. |

---

## 8. Wording and trust rules (normative)

| ID | Requirement |
|---|---|
| UX-48 | "Limited shared history" MUST be used for hidden or missing counts. Negative phrasing such as "no 1337 hires" MUST NOT be derived from missing data. |
| UX-49 | Employer requirements, applicant reports and preparation advice MUST be labeled as separate sources. |
| UX-50 | A company story MUST NOT promise a repeat interview, an offer or a company policy. |
| UX-51 | Demo, fixture or fictional content MUST carry a visible demo label everywhere it appears (PROD-12). |
| UX-52 | Source name, attribution and last-check date MUST be shown on every job card as required by the source policy. |
| UX-53 | The app MUST state that link clicks do not record applications and that contributors control publication. |
| UX-54 | UI text MUST avoid universal scores, "best company" claims and predicted acceptance odds (PROD-11). |

---

## 9. Frameworks and tools (normative)

All required UI tools MUST be open source under an OSI-approved license. Components consume typed artifacts and view models from [contracts](contracts.md); they MUST NOT fetch, score, count or filter on their own (CON-06).

| Purpose | Tool | License | Constraint it enforces |
|---|---|---|---|
| App shell and routing | Next.js App Router | MIT | Server-rendered pages and authenticated server actions; secret-free client bundle |
| Components | React, shadcn/ui, Radix UI | MIT | Accessible primitives (dialog, tabs, disclosure) and semantic controls |
| Styling | Tailwind CSS | MIT | Consistency; no functional behavior in styles |
| Workspace state | Zustand | MIT | Typed store for panel, selection, shortlist version and drafts (contract shape) |
| Schema validation | Zod (shared contracts) | MIT | Chat events, selected context and action payloads validated before use |
| Agent panel streaming | Vercel AI SDK UI helpers / shared SSE client | Apache-2.0 | Consumes typed `ChatEvent` streams from the server route; the browser never calls the inference endpoint directly |
| Markdown and text rendering | Plain text or `react-markdown` (MIT) without raw HTML, plus DOMPurify if HTML is ever allowed | MIT / Apache-2.0 OR MPL-2.0 | No unsanitized HTML from stories, jobs or the model |
| Accessibility lint | `eslint-plugin-jsx-a11y` | MIT | Build-time hints for ARIA and keyboard rules |
| End-to-end tests | Playwright | Apache-2.0 | Core flow tests on desktop and narrow viewport |
| Accessibility checks | axe-core with Playwright | MPL-2.0 | Automated WCAG checks on main screens |
| Unit and component tests | Vitest, Testing Library | MIT | Component states for empty, suppressed, error and draft-safe refresh |

Enforcement rules:

| ID | Requirement |
|---|---|
| UX-55 | Agent and server text MUST render as text or through registered typed components. `dangerouslySetInnerHTML` is forbidden unless the content is passed through the sanitizer and tested. |
| UX-56 | Every external link (offer, source, evidence) MUST pass the shared `HttpUrl` validation before rendering. Non-http(s) schemes MUST be rejected. |
| UX-57 | Components MUST NOT call services directly for agent artifacts; they receive an `Artifact` and emit named events (see contracts). |
| UX-58 | Playwright tests MUST cover the core journey and the key empty/error states (no story, model down, narrow screen, keyboard-only path). |
| UX-63 | Search and filters MUST update the list in place, without a button or a page reload, and a tapped link or filter MUST answer at once. Only pages without another student's story MAY stay in the browser's memory (30 seconds, cleared by any save), so a withdrawn story never reopens from it (ARCH-60). |
| UX-59 | Automated accessibility checks MUST run in CI on the main screens; manual keyboard and screen-reader checks remain required for the release gate (PLAN rules). |

---

## 10. Expected edge cases and best solutions (normative)

### 10.1 Empty and unavailable states

| ID | Situation | Required response |
|---|---|---|
| UX-E1 | No public repositories | Manual contribution entry and a "student-reported" label |
| UX-E2 | Too little career evidence | Tentative suggestions and one question about interests |
| UX-E3 | No company stories | Listing-based preparation with a clear source label |
| UX-E4 | No placement history | "Limited shared history", with no negative judgment |
| UX-E5 | No matching jobs | Explain which filters excluded roles and offer specific changes for confirmation |
| UX-E6 | Expired or inaccessible role | Stop recommending it and offer related eligible roles |
| UX-E7 | Model unavailable | Keep browsing, editing, ranking and withdrawal usable; show retry for explanations |
| UX-E8 | 42 access required | Offer connect or reconnect without exposing restricted content |

### 10.2 Interaction edge cases

| ID | Case | Required solution |
|---|---|---|
| UX-E9 | Model streaming stops midway | Keep completed tool results and last valid view; mark the turn incomplete; offer retry (UX-33). |
| UX-E10 | Background summary or job update arrives while the student edits a profile or story draft | Do not replace the draft or steal focus; show a non-blocking notice; refresh after save or navigation (ARCH-67). |
| UX-E11 | Story is withdrawn or reported while the student is reading it | Change the view to "unavailable", remove source-dependent practice cards, keep the back path (ARCH-62). |
| UX-E12 | Chat is asked about "the second one" after the shortlist changed | Use stored result IDs of the displayed list; ask which item if ambiguity remains (UX-35). |
| UX-E13 | Student clicks **Open original offer** twice or returns later | The link click records nothing; the role remains in the shortlist; the source link is unchanged (UX-19). |
| UX-E14 | Choice card answer is double-clicked or retried on a slow network | Disable after first accepted send; server rejects duplicates by message/request ID (UX-32). |
| UX-E15 | Only one source imported, or one source failed | Show each source status separately; keep usable evidence; show reconnect (UX-02 screen contract, ARCH-75). |
| UX-E16 | Ambiguous company name entered in the quick record | Ask the student to confirm the canonical company and field; keep the record private until resolved (UX-17). |
| UX-E17 | Small group count is on the edge (for example two consenting contributors plus the viewer) | Never show a number or "only one more needed"; show "Limited shared history" only (ARCH-52). |
| UX-E18 | Session expires during an edit or chat | Preserve the draft, return to sign-in, restore the view after login without losing edits. |
| UX-E19 | Long story, many themes or long job title | Wrap text without truncating required facts (mandatory skills, source, date); no hidden content behind hover (UX-43). |
| UX-E20 | User opens chat on a phone while reading a role | Selected role stays visible above the composer; back returns to the same role and scroll position (UX-44, UX-03). |
| UX-E21 | Screen reader user follows streamed tool steps | Announce completion politely once; do not re-announce every token (UX-45). |
| UX-E22 | Fit-only toggle is changed while a role is open | Shortlist reorders in place, the open role keeps its identity, and the ordering signal in the explanation updates (UX-20). |
| UX-E23 | Fixture or demo account appears in a shared screen | Visible demo label; the data is isolated from live summaries and matches (UX-51). |

---

## 11. References

### Standards

| Reference | Use |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessibility level AA baseline |
| [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | Roles, states and properties |
| [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) | Dialog, disclosure, tab and keyboard patterns |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | External link validation |

### Tools and libraries

| Tool | Reference |
|---|---|
| Next.js | <https://nextjs.org/docs> |
| shadcn/ui | <https://ui.shadcn.com> |
| Radix UI | <https://www.radix-ui.com> |
| Tailwind CSS | <https://tailwindcss.com> |
| Zustand | <https://zustand.docs.pmnd.rs> |
| Zod | <https://zod.dev> |
| AI SDK OpenAI-compatible providers | <https://ai-sdk.dev/providers/openai-compatible-providers> |
| Playwright | <https://playwright.dev> |
| axe-core | <https://github.com/dequelabs/axe-core> |
| DOMPurify | <https://github.com/cure53/DOMPurify> |

### Design references (informative)

Interaction patterns examined in Reactive Resume's [assistant dock](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/dock.tsx), [question cards](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/question-card.tsx) and [approval UI](https://github.com/reactive-resume/reactive-resume/blob/0d44d18061487c6138e8aa2365212b64f58ab83c/apps/web/src/features/assistant/tool-approvals.tsx). These are design inspirations, not adopted dependencies.

Project documents: [Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [Job sourcing](job-sourcing.md) · [Build plan](implementation-plan.md)
