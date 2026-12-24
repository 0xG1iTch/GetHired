# How the agent helps a student decide

A student can ask “What should I apply for?” before they know a job title. Begin with their work. Return a small decision they can check and act on.

## First session

1. Gather projects, individual contributions, optional experience and preferences. A language detected in a repository is a suggestion. Ask the student to confirm it.
2. Compare directions. Explain which contribution supports each one. If there is little evidence, ask about one piece of work the student can explain. Leave the direction editable.
3. Read eligible catalogue matches for the signed-in account. Keep live 42 results inside the private Intra view.
4. Turn each match into [advice](scoring-and-network.md). Put at most three priorities in the brief. An interview or overdue follow-up can take precedence.
5. Attach actions to the decision. A student should be able to inspect the source, prepare a question or practise a gap without starting another search.

## Example conversation

> **Student** I have never worked in a company. Does my project count?
>
> **Agent** You described fixing a timeout and writing a regression test. That gives you a debugging example for a backend interview. What did you personally change?
>
> **Student** I wrote the test. My teammate fixed the bug.
>
> **Agent** Then lead with reproducing the failure and proving the fix. Leave implementation credit with your teammate.

This example illustrates the expected distinction. A conversation alone should never silently confirm a skill.

## Follow-up rules

| Student asks | Relevant context | Response |
|---|---|---|
| Why the second one? | Prior ordered cards, selected role and confirmed evidence | Explain that card. If the reference is lost, ask which role. Avoid listing all matches again. |
| Will they accept 1337? | Original qualification wording and permitted placement aggregate | Quote the condition, explain uncertainty and offer an editable question. |
| What would change this? | Missing skill and affected opportunities | Suggest an exercise with an observable result. Recheck after confirmation. |
| I was rejected | Recorded application outcome | Respect the closed state. Suggest an alternative without guessing the reason. |
| Can you send it? | Student-reviewed draft | Leave sending to the student. |

## Returning to the workspace

The catalogue can change while the student is away. The workspace refreshes when idle and on return. It reads current evidence and application state. An active employer without another priority opening can become a monitoring suggestion. A refresh must preserve the conversation and unfinished work.

If a source, model or network fails, keep the distinction between “could not check” and “nothing suitable”. Use the guided path when available. See [recovery limits](connectivity.md).
