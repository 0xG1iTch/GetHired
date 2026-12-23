# GetHired in 19 drawings

One idea per page, in 7 chapters, from the idea to the judges. Checked against the code on 2026-12-23.

**How to study it:** read one page, cover the answer, say it out loud, then check. Short on time? Pages 1, 3, 4, 13 and 19.

**How to read a page:** a dashed orange arrow means not connected yet. Codes like A7 are tasks in [TASKS.md](../../TASKS.md).

| Page | It answers |
|---|---|
| **The idea** | |
| [1. The story](rendered/01-story.png) | What is GetHired for? |
| [2. The map](rendered/02-map.png) | Who talks to GetHired? |
| [3. What works today](rendered/03-today.png) | What is real, and what is still a plan? |
| **How it's built** | |
| [4. The tech stack](rendered/04-tech-stack.png) | What runs in the browser, on our server, and outside? |
| [5. Who may call who](rendered/05-code-map.png) | Which folder does what? |
| [6. The contract](rendered/06-contract.png) | How do two people build at the same time? |
| [7. What the database keeps](rendered/07-tables.png) | Where will the data live? |
| **When you click** | |
| [8. You press a button](rendered/08-click-steps.png) | What happens between a click and "saved"? |
| [9. You ask the chat](rendered/09-chat-steps.png) | What does the AI do, step by step? |
| [10. Sign in with GitHub (planned, A1)](rendered/10-signin-steps.png) | How do we know who you are? |
| **The brain** | |
| [11. From project to skill](rendered/11-skills-steps.png) | What if the AI invents something? |
| [12. How a job gets its score](rendered/12-score-steps.png) | Where does 76.4 come from? |
| [13. The formula and the AI](rendered/13-formula-vs-ai.png) | Why two of them? |
| **Trust** | |
| [14. Every row has a lock](rendered/14-locks-story.png) | Can one student see another's data? |
| [15. Small numbers talk too much (planned, Y3)](rendered/15-privacy.png) | Why is a "2" dangerous? |
| **Going live** | |
| [16. From code to live site](rendered/16-ship-steps.png) | How does a change reach users? |
| [17. Two drawers for keys](rendered/17-keys.png) | Where does each secret go? |
| **For the judges** | |
| [18. Why these tools](rendered/18-why-these-tools.png) | Why this and not that? |
| [19. When the judges ask](rendered/19-judges-qa.png) | Can you answer without looking? |

## The idea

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

### 10. Sign in with GitHub (planned, A1)

![Sign in with GitHub (planned, A1)](rendered/10-signin-steps.png)

## The brain

### 11. From project to skill

![From project to skill](rendered/11-skills-steps.png)

### 12. How a job gets its score

![How a job gets its score](rendered/12-score-steps.png)

### 13. The formula and the AI

![The formula and the AI](rendered/13-formula-vs-ai.png)

## Trust

### 14. Every row has a lock

![Every row has a lock](rendered/14-locks-story.png)

### 15. Small numbers talk too much (planned, Y3)

![Small numbers talk too much (planned, Y3)](rendered/15-privacy.png)

## Going live

### 16. From code to live site

![From code to live site](rendered/16-ship-steps.png)

### 17. Two drawers for keys

![Two drawers for keys](rendered/17-keys.png)

## For the judges

### 18. Why these tools

![Why these tools](rendered/18-why-these-tools.png)

### 19. When the judges ask

![When the judges ask](rendered/19-judges-qa.png)

## Word list

| Word | In plain words | Page |
|---|---|---|
| Frontend / client | the part that runs in the user's browser | 4 |
| Backend / server | the part that runs on our machine, out of sight | 4 |
| API route | an address on our server that a program can call, like `/api/chat` | 9 |
| Server action | a button or form that runs a function on our server | 8 |
| Status code | the server's short answer: 200 fine, 4xx your request, 5xx our side | 9 |
| Contract / schema | the agreed shape of the data | 6 |
| Validation | checking that data has the right shape (Zod does it) | 6 |
| Mock or demo data | made-up data used until the real data is connected | 3 |
| Stub | a placeholder function with the final name and a fake answer | 3 |
| Table, row | a sheet, and one line in it | 7 |
| Foreign key | a row that points to a row in another table | 7 |
| Migration | a file that changes the tables, run once, in order | 7 |
| OAuth | signing in through GitHub, without giving us your password | 10 |
| Session, cookie | how the site remembers you between pages | 10 |
| Tool calling | the AI asks our code to run a function from a fixed list | 9 |
| Hallucination | the AI invents something and sounds sure | 11 |
| Guardrail | code that refuses a bad AI answer | 11 |
| Prompt injection | text that tries to give the AI orders | 9 |
| Deterministic | same input, same answer, each time | 13 |
| RLS | Row Level Security: the database checks each row's owner | 14 |
| Suppression | hiding a number because the group is too small | 15 |
| CI/CD | robots that check each change, then put it online | 16 |
| Environment variable | a setting or key kept outside the code | 17 |
| Modular monolith | one app, with clean walls inside | 18 |

## Changing a page

The `.excalidraw` files here are the originals: edit those, in VS Code or at excalidraw.com. The images in `rendered/` are made from them, so never edit an image. After changing an original, redraw its image:

```
node <aymane-ai-hub>/skills/explain/draw-kit.mjs docs/learn
```

When a task is finished, page 3 is the first one to update.
