import type { ChatContext } from "@/lib/contracts";

const START = ["Which roles fit me right now?", "What should I do next?", "Sort my openings by fit only", "What do interviewers really ask about SQL?"];
const ROLE = ["Why does this role fit me?", "What is missing for this role?", "Prepare me for this role"];
const COMPANY = ["What does this company look for?", "How did students get in here?", "Which of its offers fits me best?"];
const PAGES: [string, string[]][] = [
  ["/opportunities", ["Compare the first two roles", "What is missing for the first role?", "Sort my openings by fit only"]],
  ["/companies", ["Which companies hire for my path?", "How did students get their internship?"]],
  ["/stories", ["How did students get their internship?", "What do interviewers really ask about SQL?"]],
  ["/roadmap", ["What should I learn next?", "Which career direction fits me?"]],
  ["/market", ["What should I learn next?", "Which roles fit me right now?"]],
  ["/cv", ["Which projects prove my skills?", "What should I learn next?"]],
  ["/events", ["What should I learn next?", "Which roles fit me right now?"]],
  ["/applications", ["Which follow-ups are due?", "Prepare me for an interview"]],
];

/** Questions that make sense where the student is. The assistant can answer each one (UX-110). */
export function pagePrompts(path: string, { selected, visibleJobIds }: ChatContext) {
  if (selected) return selected.kind === "job" ? ROLE : COMPANY;
  const here = PAGES.find(([page]) => path === page || path.startsWith(page + "/"))?.[1] ?? START;
  return visibleJobIds.length < 2 && path.startsWith("/opportunities") ? START : here;
}
