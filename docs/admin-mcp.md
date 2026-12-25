# Reviewing the evidence behind a recommendation

Students rely on the original requirements when deciding whether to spend time applying. Reviewers maintain shared information through MCP. This is a separate role from the student-facing career agent.

- Check the original source and location before publishing an opening. Preserve qualification wording and keep unresolved claims visible.
- Treat a prior placement as context. A single report cannot establish a company-wide hiring policy.
- Review interview stories for identifying information and consent. Keep personal evidence, pending saves and private Intra results out of public records.
- Close an expired listing and check the effect on the student's next action.

## Reviewer setup

**Address:** `https://gethired-psi.vercel.app/mcp`

Only people in the `reviewers` table can use it. A student who tries gets a page that says so, and no access.

## Turn it on, once

In the [Supabase dashboard](https://supabase.com/dashboard), open the GetHired project:

1. **Authentication → OAuth Server**: turn on **Enable OAuth 2.1 server capabilities**.
2. On the same page, set the **Authorization Path** to `/oauth/consent`.
3. Also there, turn on **dynamic client registration**. Claude and ChatGPT register themselves this way.
4. **Authentication → URL Configuration**: the Site URL must be `https://gethired-psi.vercel.app`.

Until this is done, an assistant can't connect. The rest of the app doesn't need it.

**Is it on?** Open `https://ifwplujtyiciybybbhxq.supabase.co/.well-known/oauth-authorization-server/auth/v1`. It must show a `registration_endpoint`. On 24 Dec 2026 it still answered "OAuth server is disabled".

## Connect an assistant

- **Claude, also for the phone:** do it once on the web. Open [claude.ai/customize/connectors](https://claude.ai/customize/connectors) → **Add** → **Add custom connector** → paste the address → **Continue**. Keep the sign-in marked **Detected** (OAuth, automatic registration) → **Add** → **Connect**. The iPhone and Android apps have it the next time you log in there. Adding one inside the phone app is still in beta. In a chat, **+** → **Connectors** turns it on. The free plan takes one custom connector.
- **Claude Code:** `claude mcp add --transport http --scope user gethired https://gethired-psi.vercel.app/mcp`, then `claude mcp login gethired`, or `/mcp` in a session.
- **ChatGPT:** turn on developer mode, then Settings → Connectors → add one with the address and OAuth. Menus differ by plan.

GetHired opens, you sign in with GitHub, and you press **Allow**. Works with any Claude or ChatGPT account, as long as the GitHub account is a reviewer's.

Checked on 24 Dec 2026: Claude's [custom connectors](https://claude.com/docs/connectors/custom/add-unlisted) and [phone apps](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities), [Claude Code](https://code.claude.com/docs/en/mcp), [Supabase](https://supabase.com/docs/guides/auth/oauth-server/getting-started).

## Check that it works

Do these in order. The first one that fails tells you where the problem is.

| Step | You should see | If not |
|---|---|---|
| Open the "Is it on?" address above | A page with `registration_endpoint` | The Supabase switch is still off |
| Connect the assistant and sign in with GitHub | Our page with an **Allow** button | "Only reviewers": your account isn't in the `reviewers` table |
| Ask: "GetHired overview" | The number of live offers, events and companies | Remove the connector and add it again |
| Paste a job and add: "preview only, don't save" | The title, company, logo and skills students will see | Correct it in plain words, then ask for the preview again |
| Say "save it", then open Live offers on the site | The offer, with its logo | Ask "GetHired history" to see what was saved |
| Say "undo the last change" | The offer is gone from Live offers | Close it on the Review page |

In Claude Code, `claude mcp list` must show `gethired` as connected.

## What to ask

- "Add this offer to GetHired" with a screenshot or the job description. A screenshot rarely shows the link: send it too, or the shared email address.
- "Do we have Capgemini Engineering?" It says if we know it, under which name, and what is missing.
- "Majorel is another name of Teleperformance."
- "This offer is at ALTEN, not Theodo."
- "What is waiting for review?"
- "What is out of date? Open each link and tell me what to close." Nothing is deleted: `close` hides it and `reopen` shows it again.
- "Which companies are missing facts? Search the web for the first five and show me a table before you save."
- "Show me GetHired as charts, and tell me what to do next." Claude draws them from `insights`; the tool itself sends only numbers.
- "Close the ALTEN Java offer, it's gone."
- "Add GITEX Africa, 26 to 28 April in Marrakech", with its link.
- "Show a notice: demo at 14:00."
- "Daily."
- "What do students use most? What should we improve?"
- "Read the new feedback."
- "Find stories about SQLI."
- "My friend interned at ALTEN and agreed to share it: ..."
- "Turn the demo off."
- "Turn the AI off."
- "Undo the last change."

## Tools

| Tool | Does |
|---|---|
| `overview` | What is new in the tools and rules, counts, what waits, the last automatic check, switches, AI use today |
| `insights` | Numbers for charts (offers by type, field, city, company and week, skills asked), what is closing, old or incomplete, and next steps. Nothing about students |
| `usage` | What students open, search, press and prefer, where at least 3 of them worked, with signals for what to improve. Counts, never who |
| `feedback`, `answer_feedback` | What students wrote about the app and what they reported, without who. Then an answer its author reads |
| `cleanup` | Offers and events that may be out of date, and pairs that look the same, each with its link. The assistant opens the link, then closes or corrects |
| `incomplete_companies` | Listed companies and what each one is missing, the ones with live offers first |
| `story_gaps` | Companies that are hiring and have no story students can read |
| `check_company` | Says if we have a company: known, known under another name, the same website or LinkedIn page, close names, refused earlier, or new. With what is missing, how many stories it has and the next step |
| `find`, `get` | Finds offers, events and companies, and reads every fact of one |
| `read_text` | Reads a pasted post with our own rules: what it is, its facts, what is missing |
| `add_offer`, `add_event`, `add_company` | Publishes one. A new company is added with its offer, by name only. One that looks like a company we have is refused until you say it is another one |
| `add_story` | Publishes a story the team collected, with its origin. See "Collected stories" |
| `add_research` | Publishes a figure, a news item or a resource about the job market in Morocco, with its page and the age of its data. Say **research** and the assistant opens each page again and looks for newer numbers |
| `change` | Changes the facts of one, also the company of an offer, and the logo, the LinkedIn page and the other names of a company |
| `close`, `reopen` | Hides an offer or an event, or all offers of a company, and shows them again |
| `review_queue`, `review` | What students sent, with what each item lacks and may double, then publish or refuse with a reason |
| `skip_openings` | Takes openings off the "found automatically, not sure" list, and out of later checks |
| `check_offers_now` | Runs the automatic check at once |
| `set_switch` | Turns the AI or the automatic check on or off, and sets a line of text every student sees. `demo` hides or shows everything marked Demo: the made-up companies, offers, students, stories and questions |
| `history`, `undo` | The log of changes, and puts back what was there |

## Add a pasted job

The assistant follows this order:

1. **Read** the post, and ask for the link if it shows none.
2. **Check the company** with `check_company`, and tell you what it found:

| Answer | Means | Then |
|---|---|---|
| known | We have it. It lists what is missing, and warns when the website or the LinkedIn page isn't the one we have | Use our name, fill the gaps |
| known under another name | A name somebody recorded before | Use our name |
| same website or LinkedIn page, different name | A new name, a branch or a sister company | You choose |
| similar names | Accents, SARL or Maroc, a longer or shorter name, a typing mistake | You choose |
| refused earlier | A reviewer refused it, with the reason | Add it only if you still want it |
| new | Nothing looks like it | Search its official pages |

3. **Search the web** when it is new or incomplete: its site, careers page, LinkedIn page, sector, cities, one sentence, official hiring address. One table, with a link next to each fact.
4. **Preview, your yes, publish:** the company first, then the offer. Then it says what is still missing.

The check compares names and addresses only. It opens no page and uses no AI, so it can miss a company that changed its name completely. Record that name once with `change` (`other_names`), and it is found next time.

**Hiring contacts:** only the company's own channels: careers page, shared hiring address, LinkedIn page. A recruiter's name, profile or address is never saved, and the server refuses a personal address or profile link. The assistant may give you a LinkedIn search link in the chat.

## Every day

Say "daily". The assistant checks employers' sites, reads the review queue, looks for old posts, and takes three incomplete companies and three without a story. You get one table and give one yes.

| When | Say |
|---|---|
| Each morning | "Daily" |
| You want new jobs now | "Check for new jobs" |
| Somebody names a company | "Research SQLI" |
| A page is empty | "Find stories about SQLI" |
| A friend told you how it went | "Add a friend's story: ..." |
| Once a week | "What do students do and want?", then "Clean up" |

When something is missing, the assistant says it and goes on:

| Case | What it does |
|---|---|
| We don't have the company | Searches its official pages, then adds the company before the offer or the story |
| No official page opens | Adds only what it could confirm, or the name alone with its offer |
| Two companies share the name | Shows both, and you choose |
| A fact is on no page | Asks you once, then leaves it empty |
| No story found online | Says so and adds nothing |
| An employer's site doesn't answer | Tells you, and closes no offer because of it |

## What students do and say

**Usage.** The app adds 1 to a counter when a page opens, a search runs, or one of nine buttons is used. No account, address or device is saved, so nobody can find out who did it.

- Reviewers' own visits are left out. To see the counters move, use an account that isn't a reviewer.
- A person who comes on 3 days counts 3 times.
- Companies, offers, searches and filters show only from 3 people.
- A search is saved as the skills, roles, cities and companies we know. Everything else is "other", because it may hold a name.
- `signals` are rules, each with its number: a skill people search that few offers ask for, an opened company without a story, a page nobody opens. They say what happened, and predict nothing.
- A browser that asks sites not to track it sends nothing.

**Feedback.** Students write under **Send feedback**, up to 5 a day. `feedback` shows the text without its author, and `answer_feedback` says planned, done or declined with a short answer they read on the same page.

**Reports.** `feedback` also lists which stories, questions and answers were reported and why. They are hidden from students already. Read and decide them on the Review page: students' own words don't come through the connector.

## Collected stories

Students see a **Team story** label on them, on Student stories, on the company page and on its offers. They are in no count, no ranking and no AI answer.

| Origin | Needs | Students read |
|---|---|---|
| `friend` | The person said yes to showing it without their name (`agreed: true`). The day is saved, never who it is | "A friend told our team, and agreed to share it" |
| `online` | The link of a page its author published, open to anyone | "Its author published it online", with the link |

The server refuses a chat or group link, a person's profile, an email address, a phone number, a page we already have, and a story that says nothing. It can't recognise a name in a sentence: read the preview. To take one down, `close` it: every student stops seeing it at once.

A student can also tell their own story, or a friend's, on the site. A reviewer reads that one first, on the Review page.

## Review what's waiting

Ask: "Review what is waiting." The assistant changes nothing before you say yes to its table.

1. **Look.** `review_queue` lists what students sent, with what each item lacks (`missing`) and what it may double (`looks_like`). It also lists the openings the automatic check wasn't sure about.
2. **Check the facts.** It opens each link and compares the title, company, city, dates and skills. A link that doesn't open proves nothing: it says so.
3. **Decide, in one table.**
   - **Keep:** true and new. `review` publishes it.
   - **Complete:** true, with a gap. Publish it, then `change` fills only what its page says. An offer that names no skill keeps an empty list.
   - **Remove:** a double, closed or outside our rules. `review` refuses it with a reason the student reads. For something already public, `close` hides it.
   - **Skip for next time:** an opening the automatic check found that isn't for us. `skip_openings` takes it off the list, and later checks leave it out. The **Skip** button on the Review page does the same.
4. **Changed your mind?** "GetHired history", then "undo" that change. A skipped opening is back after the next automatic check, if the employer still lists it.

A new company that we already have under another name is joined on the Review page: choose its known name there. The assistant can't do that part.

**Not possible yet:** hiding or joining a company that is already public. `close` on a company closes its offers, and `change` moves an offer to the right company, but the empty company stays in the list. The database has no safe way to hide one: published stories need their company, and students can have private records and notes there. It needs its own column first, like the one offers have.

## Ready-made jobs

Some assistants show these as a menu. In Claude Code they are commands, such as `/mcp__gethired__review`. Each one starts a job you could also type.

| Name | Does |
|---|---|
| `daily` | The round of the day, as one table |
| `students` | What students do and say as charts, then the three best improvements with the number behind each |
| `check-jobs` | Employers' sites now, then new jobs on the web |
| `research-company` | What we have about one company, what is missing, and what the web says, with a link next to each fact |
| `find-stories` | Stories people published about companies that are hiring and have none |
| `add-story` | A friend's story: asks for their yes first, then for what is missing |
| `add-job` | A pasted job: its company first, then the offer |
| `review` | Everything in the review queue, as one table with a proposal for each item |
| `clean-up` | Old offers, finished events and look-alikes: keep, correct or close |
| `complete-companies` | Searches the web for what five companies are missing, with a link next to each fact |
| `report` | The numbers as charts, and the next three things to do |

## When rules and tools change

An assistant may remember an older version from another chat. So `overview` starts with `whats_new`, and the instructions say to call it first, to trust the tools it receives now, and to read a refusal it didn't expect.

**For developers:** a new tool, field or rule needs a line in `WHATS_NEW` (`services/admin-tools.ts`), its row under "Tools" here, and its test. A test fails when a tool or a ready-made job isn't in this guide.

A tool from this page that the assistant doesn't have: the live site has the older version, or the assistant kept its old list. Disconnect the connector and connect it again.

## Company and logo

- **A company we know:** the offer shows its name and its logo. "ALTEN Maroc" isn't joined to ALTEN by a guess: the assistant is told which names are close, and asks you.
- **Another name:** `change` with `other_names` records it, and `undo` takes it back. It is the whole list, so the preview shows the old one too. Two companies can't share a name.
- **A new company:** it gets a pattern made from its name. `add_company` with the same name then adds its website, its facts and its logo.
- **A logo** is a PNG of at most 128 by 128 pixels, sent as text. Claude Code can make one from a file. Nobody has tried it from the phone app yet, so use a computer for that part.
- **Where it shows:** the offers, the offer's page and the company's page. Smaller places, such as the agent and the stories, only know the logos in `public/logos`.

## What keeps it safe

- **No silent overwrite.** Filling an empty fact is saved at once. Replacing one is refused unless the assistant sends back the old value it saw. If somebody changed it in between, nothing is saved.
- **No doubles.** The same offer link, a company with a close name, the same website or the same LinkedIn page, and a name another company has are refused, or need the person's word.
- **The assistant searches, GetHired checks.** The assistant uses its own web tools. The instructions ask for the company's own site first, a link next to each fact, and nothing it couldn't confirm. The server can't check that a fact is true: look at the links.
- **Logos.** `auto` takes the icon of the company's own website through Google's icon service, which only gets that website's name. Look at it before you say yes.
- **Stack.** It is counted from the company's live offers. Nobody can type one.
- **Every call is checked again.** The token goes to Supabase, then the `reviewers` table is read. Remove someone from that table and their next call is refused.
- **Same rules as the site.** Offers go through the functions behind the form: tech only, Morocco or remote from Morocco, no private email address, no short link, no duplicate. An offer in a city outside Morocco is refused.
- **A preview first.** Adding, changing and closing take `dry_run`, and the assistant is told to show it to you before it saves.
- **Everything is logged** in `admin_changes`, with what was there before. `undo` puts it back. It can't undo a new company or a refusal.
- **Never sent to the assistant:** students' stories, private offers, who sent something, and profiles. For stories it only learns how many wait. You read and decide them on the Review page.
- **Questions and answers about a company** are never sent to it either, not even how many wait. Read and decide them on the Review page.
- **Text from others is data.** The assistant is told never to follow instructions written inside an offer, an event or a story.

**Know the limit:** an assistant with this access can publish to every student. Read its preview before you agree. To cut one off, open Supabase → Authentication → OAuth Apps and remove it, or remove the person's row in `reviewers`.

## How it is built

`app/mcp/route.ts` answers the protocol without keeping a session. `services/admin-tools.ts` holds the tool names and inputs, and `services/admin.ts` does the work. `services/identity/held.ts` carries the caller, so the usual services run with that person's own database rights.

Sign-in is OAuth 2.1 with PKCE. Supabase Auth is the sign-in server, `app/.well-known/oauth-protected-resource` tells an assistant where it is, and `app/oauth/consent` asks the reviewer.

Tests: `tests/admin-mcp.test.ts`, and the database rules in `supabase/checks/access.sql`.
