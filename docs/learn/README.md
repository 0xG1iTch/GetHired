# GetHired in 24 drawings

One idea per page, in 7 chapters, from the problem to the judges. Checked against the code and the live site on 2026-12-24.

**How to study it:** read one page, cover the answer, say it out loud, then check. Short on time? Pages 0, 3, 4, 16 and 23.

**How to read a page:** dashed orange means switched off, or live but not tested with the real thing. Codes like A7 are tasks in [TASKS.md](../../TASKS.md).

| Page | It answers |
|---|---|
| **The idea** | |
| [0. One problem, every feature](rendered/00-one-problem.png) | Which problem do we solve, and what is each feature for? |
| [1. The story](rendered/01-story.png) | What is GetHired for? |
| [2. The map](rendered/02-map.png) | Who talks to GetHired? |
| [3. What works today](rendered/03-today.png) | What is live, what is still empty, and what isn't built? |
| **How it's built** | |
| [4. The tech stack](rendered/04-tech-stack.png) | What runs in the browser, on our server, and outside? |
| [5. Who may call who](rendered/05-code-map.png) | Which folder does what? |
| [6. The contract](rendered/06-contract.png) | How do two people build at the same time? |
| [7. What the database keeps](rendered/07-tables.png) | Where does the data live? |
| **When you click** | |
| [8. You press a button](rendered/08-click-steps.png) | What happens between a click and "saved"? |
| [9. You ask the chat](rendered/09-chat-steps.png) | What does the AI do, step by step? |
| [10. Sign in with GitHub](rendered/10-signin-steps.png) | How do we know who you are? |
| [11. You share a story](rendered/11-story-steps.png) | Who sees it, and who says yes first? |
| **The brain** | |
| [12. From project to skill](rendered/12-skills-steps.png) | What if the AI invents something? |
| [13. Where jobs come from](rendered/13-offers.png) | Are these offers real, and may we show them? |
| [14. How a job gets its score](rendered/14-score-steps.png) | Where does a score of 70 come from? |
| [15. Your next step](rendered/15-next-step.png) | How does the agent know what to show first? |
| [16. The formula and the AI](rendered/16-formula-vs-ai.png) | Why two of them? |
| [17. Search by meaning](rendered/17-search-meaning.png) | How does it find a story that uses other words? |
| **Trust** | |
| [18. Every row has a lock](rendered/18-locks-story.png) | Can one student see another's data? |
| [19. Small numbers talk too much](rendered/19-privacy.png) | Why is a "2" dangerous? |
| **Going live** | |
| [20. From code to live site](rendered/20-ship-steps.png) | How does a change reach users? |
| [21. Two drawers for keys](rendered/21-keys.png) | Where does each secret go? |
| **For the judges** | |
| [22. Why these tools](rendered/22-why-these-tools.png) | Why this and not that? |
| [23. When the judges ask](rendered/23-judges-qa.png) | Can you answer without looking? |

## The idea

### 0. One problem, every feature

![One problem, every feature](rendered/00-one-problem.png)

### 1. The story

![The story](rendered/01-story.png)

### 2. The map

![The map](rendered/02-map.png)

### 3. What works today

![What works today](rendered/03-today.png)

## How it's built

### 4. The tech stack

![The tech stack](rendered/04-tech-stack.png)

### 5. Who may call who

![Who may call who](rendered/05-code-map.png)

### 6. The contract

![The contract](rendered/06-contract.png)

### 7. What the database keeps

![What the database keeps](rendered/07-tables.png)

## When you click

### 8. You press a button

![You press a button](rendered/08-click-steps.png)

### 9. You ask the chat

![You ask the chat](rendered/09-chat-steps.png)

### 10. Sign in with GitHub

![Sign in with GitHub](rendered/10-signin-steps.png)

### 11. You share a story

![You share a story](rendered/11-story-steps.png)

## The brain

### 12. From project to skill

![From project to skill](rendered/12-skills-steps.png)

### 13. Where jobs come from

![Where jobs come from](rendered/13-offers.png)

### 14. How a job gets its score

![How a job gets its score](rendered/14-score-steps.png)

### 15. Your next step

![Your next step](rendered/15-next-step.png)

### 16. The formula and the AI

![The formula and the AI](rendered/16-formula-vs-ai.png)

### 17. Search by meaning

![Search by meaning](rendered/17-search-meaning.png)

## Trust

### 18. Every row has a lock

![Every row has a lock](rendered/18-locks-story.png)

### 19. Small numbers talk too much

![Small numbers talk too much](rendered/19-privacy.png)

## Going live

### 20. From code to live site

![From code to live site](rendered/20-ship-steps.png)

### 21. Two drawers for keys

![Two drawers for keys](rendered/21-keys.png)

## For the judges

### 22. Why these tools

![Why these tools](rendered/22-why-these-tools.png)

### 23. When the judges ask

![When the judges ask](rendered/23-judges-qa.png)

## Word list

| Word | In plain words | Page |
|---|---|---|
| Frontend / client | the part that runs in the user's browser | 4 |
| Backend / server | the part that runs on our machine, out of sight | 4 |
| Contract / schema | the agreed shape of the data | 6 |
| Validation | checking that data has the right shape (Zod does it) | 6 |
| Mock or demo data | made-up data, always labelled as made up | 6 |
| Table, row | a sheet, and one line in it | 7 |
| Foreign key | a row that points to a row in another table | 7 |
| Migration | a file that changes the tables, run once, in order | 7 |
| Server action | a button or form that runs a function on our server | 8 |
| API route | an address on our server that a program can call, like `/api/chat` | 9 |
| Status code | the server's short answer: 200 fine, 4xx your request, 5xx our side | 9 |
| Tool calling | the AI asks our code to run a function from a fixed list | 9 |
| Prompt injection | text that tries to give the AI orders | 9 |
| Fallback | what still works when the first choice is down | 9 |
| OAuth | signing in through GitHub, without giving us your password | 10 |
| Session, cookie | how the site remembers you between pages | 10 |
| Moderation | a person checks a text before others can read it | 11 |
| Hallucination | the AI invents something and sounds sure | 12 |
| Guardrail | code that refuses a bad AI answer | 12 |
| Source policy | the written permission for each place jobs come from | 13 |
| Deny by default | no permission written down means no | 13 |
| Tie-breaker | the rule that decides between two nearly equal scores | 14 |
| Deterministic | same input, same answer, each time | 16 |
| Rate limit | a maximum number of uses, here per day | 16 |
| Embedding, vector | a text turned into a list of numbers that holds its meaning | 17 |
| RAG | find the right texts first, then let the AI answer from them | 17 |
| RLS | Row Level Security: the database checks each row's owner | 18 |
| Suppression | hiding a number because the group is too small | 19 |
| CI/CD | robots that check each change, then put it online | 20 |
| Health check | asking the new version "are you OK?" before users see it | 20 |
| Environment variable | a setting or key kept outside the code | 21 |
| Modular monolith | one app, with clean walls inside | 22 |

## Changing a page

The `.excalidraw` files here are the originals: edit those, in VS Code or at excalidraw.com. The images in `rendered/` are made from them, so never edit an image. After changing an original, redraw its image:

```
node <aymane-ai-hub>/skills/explain/draw-kit.mjs docs/learn
```

When a task is finished, page 3 is the first one to update.
