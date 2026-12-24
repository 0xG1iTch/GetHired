// What a story leaves out. Plain rules in the browser, never the AI, so the text doesn't leave the page while it is written (UX-65).
import { skillsIn } from "./skills";
import { storyRoutes } from "./story";

export type Gap = "route" | "asked" | "advice";
/** In English or French. A gap is only a question to offer: the text can always be sent as it is. */
export function gapsIn(text: string): Gap[] {
  const has = (pattern: RegExp) => pattern.test(text);
  return ([
    ["route", has(/linkedin|referr(al|ed)|recommand[ée]|\b(career|company|their)('s)? (web)?site\b|hackathon|forum|job fair|salon|\bhow (i|they|he|she) got in\b/i)],
    ["asked", has(/\b(ask(ed|s)?|questions?|test)\b|demand[ée]/i) || skillsIn(text).length > 0],
    ["advice", has(/\b(advice|tip|prepare|should|learn(ed|t)?)\b|conseil|pr[ée]par|appris/i)],
  ] as [Gap, boolean][]).filter(([, found]) => !found).map(([gap]) => gap);
}
const others: Record<string, string> = { "Someone I know": "Someone they knew", "I contacted them": "They wrote to the company" };
/** The question for each gap, and one-tap answers that become a sentence of the story. */
export const helpFor = (gap: Gap, own: boolean): { question: string; answers: { label: string; adds: string }[] } => gap === "route"
  ? { question: own ? "How did you get in?" : "How did they get in?", answers: storyRoutes.filter((route) => route !== "Other").map((route) => { const label = own ? route : others[route] ?? route; return { label, adds: `How ${own ? "I" : "they"} got in: ${label}.` }; }) }
  : gap === "asked" ? { question: "What was asked?", answers: ["Algorithms or a coding test", "Their own projects", "Web and APIs", "SQL", "How to react to a situation"].map((label) => ({ label: own ? label.replace("Their", "My") : label, adds: `They asked about: ${(own ? label.replace("Their", "my") : label).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}.` })) }
  : { question: "What would you tell a friend?", answers: [{ label: "Add my advice", adds: "My advice: " }] };
