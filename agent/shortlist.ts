import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import type { Viewer, Match } from "@/lib/contracts";
import { skillLabel } from "@/lib/skills";
import { rankMatches } from "@/services/ranking";
import { profileEvidence } from "@/services/agent-reads";
import { sourcePolicies } from "@/services/jobs";
import { checks, prioritize, strategyNote } from "@/services/strategy";

// Only answer questions that refer back to a list. A changed search still runs the search tool.
export function listQuestion(text: string) {
  const q = text.toLowerCase().trim();
  if (/\b(find|search|refresh|instead|new|other|more|prepare|interview|apply|save|delete|dismiss|track|company|companies|stories)\b/.test(q)) return;
  const plural = /\b(those|these|them|they|matches|recommendations|shortlist|both)\b/.test(q);
  if (/\b(best|strongest|prioritize|prioritise|pick one|which one should i choose)\b/.test(q) &&
      (plural || /\b(which|one)\b/.test(q))) return "best";
  if (/\b(gaps?|missing|lack|improve)\b/.test(q) && (plural || /^what (am i missing|do i lack)[?!. ]*$/.test(q))) return "gaps";
  if (/^why[?!. ]*$/.test(q)) return "explain";
  if (plural && /\b(why(?:you)?|explain|fit[s]?|suitable|recommend|match|compare|difference)\b/.test(q)) return "explain";
}

// This response never enters a model prompt and publishes no new tool results or cards.
export async function shortlistReply(viewer: Viewer, matches: Match[], kind: NonNullable<ReturnType<typeof listQuestion>>) {
  const policies = await sourcePolicies(viewer);
  const picks = kind === "best" ? prioritize(rankMatches(matches), new Set()).slice(0, 1) : matches.slice(0, 6);
  const proof = kind === "gaps" ? null : await profileEvidence(viewer).catch(() => null);
  const projects = new Map(proof?.projects.map(p => [p.id, p.name]));
  const lines = picks.map(m => {
    const prefix = "**#" + (matches.indexOf(m) + 1) + "** " + (m.job.isFictional ? "Demo · " : "");
    if (!policies.some(p => p.id === m.job.sourceId && p.allow.sendToModel))
      return prefix + "Open this card to review the source’s requirements.";
    const met = m.met.map(e => skillLabel(e.skill)), missing = m.missing.map(skillLabel);
    const ids = new Set(m.met.flatMap(e => e.evidenceIds));
    const names = new Set(proof?.evidence.filter(e => ids.has(e.id)).map(e => projects.get(e.projectId)));
    const examples = [...names].filter(Boolean).slice(0,2).join(", ").replace(/[^\p{L}\p{N} .,_-]/gu," ").slice(0,100);
    const why = [
      met.length ? "You show " + met.join(", ") + (examples ? " through " + examples : "") : "No required skill is confirmed yet",
      m.parts.path === 1 ? "This matches your career path" : m.parts.path === 0.5 ? "This is a related field" : "",
      strategyNote(m), m.assessment?.fieldExperience ? "You’ve worked in this field" : "",
    ].filter(Boolean).join(". ");
    const gap = missing.length ? "Still to demonstrate: " + missing.join(", ") :
      m.insufficientDetail ? "The listing does not specify enough skills" : "All listed required skills are covered";
    const flags = checks(m);
    return prefix + (kind === "gaps" ? "" : why + ". ") + gap + "." +
      (flags.length ? " Check first: " + flags.join(". ") + "." : "");
  });
  const intro = kind === "best" ? (!picks.length ? "None of these has enough confirmed overlap to recommend right now." :
    checks(picks[0]).length ? "I’d clarify the requirements for this one first." : "I’d start here.") :
    matches.length > lines.length ? "Here are the first six. Ask about another by number." : "";
  const delta = [intro, ...lines].filter(Boolean).join("\n\n");
  const stream = createUIMessageStream({ execute({ writer }) {
    const id = crypto.randomUUID();
    writer.write({ type: "start" });
    writer.write({ type: "text-start", id });
    writer.write({ type: "text-delta", id, delta });
    writer.write({ type: "text-end", id });
    writer.write({ type: "finish" });
  }});
  return createUIMessageStreamResponse({ stream, headers: { "Cache-Control": "private, no-store" } });
}
