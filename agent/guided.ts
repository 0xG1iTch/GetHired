// ARCH-25, UX-35. Explicit service workflows also work without an inference provider.
import { startingRole } from "@/services/agent-reads";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import type { ChatContext, Viewer } from "@/lib/contracts";
import { readCareer } from "@/services/career";
import { brief, notices } from "./career-brief";
import { createReadTools, AGENT_TIMEOUT_MS } from "./tools";
import { skillLabel } from "@/lib/skills";
import { standing } from "@/services/next-steps";

const named = (skills: string[], none: string) => [...new Set(skills)].map(skillLabel).join(", ") || none;

export function interpret(text: string) {
  const q = text.toLowerCase();
  const word = q.match(/\b(first|second|third|fourth|fifth|\d+(?:st|nd|rd|th))\b/)?.[1]
    ?? q.match(/(?:role|job|option|number|#)\s*#?([1-9]\d?)\b/)?.[1];
  const ordinal = word ? parseInt(word) || ["first","second","third","fourth","fifth"].indexOf(word)+1 : undefined;
  const action = /\b(delete|apply|publish|withdraw|disconnect|save|consent|dismiss|forget|update|mark)\b/.test(q) ? "refuse"
    : /\b(applications?|follow[ -]?ups?|interview reminders?)\b/.test(q) ? "tracking"
    : /my goals?|remember|my preferences|career memory/.test(q) ? "memory"
    : /learning plan|action plan|next skill|learn next|work on|improve my shortlist|study plan/.test(q) ? "learning"
    : /\b(recommendations?|new (roles|jobs|openings|matches)|what.s new|companies)\b/.test(q) ? "updates"
    : !ordinal && /\bnext (best )?(steps?|moves?|actions?)\b|\bwhat (should|can|do|shall) i (do|start|improve)\b|\bwhat now\b|\bwhere (do|should) i start\b|\bam i ready\b/.test(q) ? "next"
    : /help me get hired|build my career plan|make a career plan/.test(q) ? "plan"
    : /\b(prep|prepare|practise|practice|interview prep)\b/.test(q) ? "prepare"
    : /\bcompare\b/.test(q) ? "compare"
    : ordinal || /\b(explain|gaps?|missing|this role|why)\b/.test(q) ? "explain"
    : /\b(paths?|career direction|which direction|what direction)\b/.test(q) ? "paths"
    : /\b(jobs?|roles?|openings|internships?|shortlist|fit only)\b/.test(q) ? "find"
    : /\b(skills?|evidence|projects?)\b/.test(q) ? "profile" : null;
  return { action, ordinal, fitOnly: q.includes("fit only"), scope: /\b42(.s)? (network|intra|offers?|jobs?|roles?|openings?|internships?)\b|\b(from|on|in) (the )?42\b/.test(q) ? "42" as const : /morocco|moroccan/.test(q) ? "morocco" as const : undefined };
}

export function guidedResponse(viewer: Viewer, context: ChatContext, text: string, signal: AbortSignal, reason = "") {
  const tools = createReadTools(viewer, context);
  const plan = interpret(text);
  const abort = AbortSignal.any([signal, AbortSignal.timeout(AGENT_TIMEOUT_MS)]);
  const stream = createUIMessageStream({
    onError: () => "Could not complete the guided step. Refresh the list and try again.",
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      function say(delta: string) {
        const id = crypto.randomUUID();
        writer.write({ type: "text-start", id });
        writer.write({ type: "text-delta", id, delta });
        writer.write({ type: "text-end", id });
      }
      function bounded<T>(work: PromiseLike<T> | T) {
        abort.throwIfAborted();
        return Promise.race([work, new Promise<never>((_,reject) =>
          abort.addEventListener("abort", () => reject(new Error("Stopped")), { once: true }))]);
      }
      async function step<T>(toolName: keyof typeof tools, input: object, run: () => PromiseLike<T> | T) {
        abort.throwIfAborted();
        const toolCallId = crypto.randomUUID();
        writer.write({ type: "tool-input-available", toolCallId, toolName, input });
        try {
          const output = await bounded(run());
          abort.throwIfAborted();
          writer.write({ type: "tool-output-available", toolCallId, output });
          return output;
        } catch (error) {
          writer.write({ type: "tool-output-error", toolCallId, errorText: "This step was unavailable." });
          throw error;
        }
      }
      const options = { toolCallId: crypto.randomUUID(), messages: [], context: {}, abortSignal: abort };
      say(`${reason} Guided mode · using your saved data without AI.`.trim());
      const topic = plan.action;
      if (topic === "tracking" || topic === "memory" || topic === "learning" || topic === "updates") {
        const career = await bounded(readCareer(viewer, plan.scope));
        abort.throwIfAborted();
        say(brief(career, topic));
      } else if (topic === "next") {
        const { steps } = await bounded(standing(viewer));
        say(steps.length ? steps.map((step, i) => `${i + 1}. ${step.title}. ${step.why}`).join("\n") : "Your profile is complete and no new role fits right now. Check Live offers again tomorrow.");
      } else if (plan.action === "plan") {
        const profile = await step("getProfileEvidence", {}, () => tools.getProfileEvidence.execute!({}, options));
        await step("suggestPaths", {}, () => tools.suggestPaths.execute!({}, options));
        if ("evidence" in profile && profile.evidence.length) {
          say("Your confirmed skills: " + named(profile.evidence.map(e => e.skill), "none") + ". Roles use your saved path until you confirm a change.");
          const args = { scope: plan.scope };
          const list = await step("findOpenings", args, () => tools.findOpenings.execute!(args, options));
          const top = "openings" in list && startingRole(list.openings);
          if (top) {
            const ref = { jobId: top.jobId };
            const match = await step("explainMatch", ref, () => tools.explainMatch.execute!(ref, options));
            if ("title" in match && match.title) {
              say(`Start with ${match.title} at ${match.companyName}. Confirmed matches: ${named(match.metSkills, "none yet")}. Still missing: ${named(match.missingSkills, "nothing it lists")}.`);
              const next = await step("suggestPractice", ref, () => tools.suggestPractice.execute!(ref, options));
              if ("action" in next) say(next.action + " " + next.why);
            }
          } else say("No detailed role is available for guided preparation. Check your source and engagement preferences.");
        } else say("Start with one project. What did you personally implement? Confirm that contribution in Projects & skills before we match you to roles.");
      } else if (plan.action === "refuse") {
        say("I can help you review your options. Changes and applications require your own confirmation.");
      } else if (plan.action === "paths" || plan.action === "profile") {
        const profile = await step("getProfileEvidence", {}, () => tools.getProfileEvidence.execute!({}, options));
        if ("evidence" in profile) say(profile.evidence.length ? "Confirmed skills: " + named(profile.evidence.map(e => e.skill), "none") : "You have no confirmed skill yet. Open Projects & skills and confirm one you used yourself.");
        if (plan.action === "paths") await step("suggestPaths", {}, () => tools.suggestPaths.execute!({}, options));
      } else if (plan.action === "find") {
        const args = { scope: plan.scope, sortByFitOnly: plan.fitOnly };
        const result = await step("findOpenings", args, () => tools.findOpenings.execute!(args, options));
        if ("openings" in result) say(result.openings.length ? "Open a role, compare the first two, or ask me to prepare you for one by number." : "No roles available for these preferences and source. Try another engagement or source.");
      } else {
        const positions = plan.action === "compare" ? [1,2] : [plan.ordinal];
        if (positions.some(n => n ? !context.visibleJobIds[n-1] : context.selected?.kind !== "job")) {
          say("Which role do you mean? Open a role or ask for a shortlist, then choose its position.");
        } else {
          for (const ordinal of positions) {
            const ref = ordinal ? { ordinal } : {};
            const match = await step("explainMatch", ref, () => tools.explainMatch.execute!(ref, options));
            if (!("title" in match) || !match.title) {
              say("Open the role for the full listing.");
              continue;
            }
            say(`${match.isFictional ? "Fictional · " : ""}${match.title} · ${match.companyName} · ${match.fit === null ? "Not scored, the listing names no required skills" : `Fit ${match.fit}/100`}\nEmployer asks: ${named(match.requiredSkills, "the listing names no skills")}\nYou can show: ${named(match.metSkills, "none of them is confirmed yet")}\nStill missing: ${named(match.missingSkills, "nothing it lists")}`);
            if (plan.action === "prepare") {
              const practice = await step("suggestPractice", ref, () => tools.suggestPractice.execute!(ref, options));
              if ("action" in practice) say(`${practice.action}\n${practice.why}` + (practice.communityTip ? `\nOthers encountered: ${practice.communityTip.theme} (${practice.communityTip.year}).` : "\nLimited shared history"));
            }
          }
        }
      }
      if (topic === "find" || topic === "plan") {
        const note = await bounded(notices(viewer, plan.scope)).catch(() => "");
        if (note && !abort.aborted) say(note);
      }
      writer.write({ type: "finish" });
    },
  });
  return createUIMessageStreamResponse({ stream, headers: { "Cache-Control": "private, no-store" } });
}
