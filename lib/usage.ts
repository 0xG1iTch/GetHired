// UX-95: what we count, shared by the browser and services/usage.ts. Anything that isn't listed here is never sent or saved.
export const pages: Record<string, string> = {
  "/agent": "Career agent", "/roadmap": "Career roadmap", "/roadmap/*": "One role", "/applications": "Applications", "/cv": "My CV", "/opportunities": "Live offers", "/opportunities/new": "Add an offer", "/opportunities/map": "Offers on the map", "/opportunities/*": "One offer",
  "/market": "Job market", "/companies": "Companies", "/companies/new": "Add a company", "/companies/*": "One company", "/stories": "Student stories", "/stories/new": "Tell a story", "/stories/*": "Edit a story", "/events": "Events", "/events/new": "Add an event",
  "/people/*": "A student's public profile", "/feedback": "Send feedback", "/settings": "Settings", "/settings/*": "Settings, one part", "/connections": "Connect accounts",
};
/** The kind of page, never which student or which private item it shows. */
export const pageOf = (path: string): string | undefined => path in pages ? path : Object.keys(pages).find((p) => p.endsWith("/*") && path.startsWith(p.slice(0, -1)));
/** What makes this browser a new person today: a company or an offer once, whatever its tabs, and only the first search of the day. "react" then "react intern" is still one person. */
export const onceKey = (page: string, open: string, query: string): string | null => open !== page ? open : !query ? null : ["/companies", "/opportunities"].includes(page) ? "search" : `${page}?`;
/** Each one is a data-use on a button, a link or a form. */
export const actions = { apply: "Open an offer on the employer's site", track: "Follow an offer", ask: "Ask the career agent", path: "Choose a career path", cv: "Print or copy a CV", message: "Copy or open a message to a company", story: "Save a story", question: "Send a question or an answer", feedback: "Send feedback" } as const;
export type Action = keyof typeof actions;
export const feedbackKinds = { idea: "An idea", problem: "A problem", love: "Something I like" } as const;
export const feedbackStatus = { new: "Sent. We read all of it.", planned: "We plan to do it.", done: "Done.", declined: "We won't do it." } as const;
