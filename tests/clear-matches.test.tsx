// Honest scores, real next steps, and an agent that knows the student (ARCH-42, UX-21, UX-23, SRC-10).
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { createCareerAgent } from "@/agent/career-agent";
import { interpret } from "@/agent/guided";
import { Prose } from "@/components/chat/prose";
import { FitBreakdown, FitNumber } from "@/components/opportunities/fit";
import { OthersEncountered } from "@/components/stories/others-encountered";
import { People1337 } from "@/components/companies/people";
import { evidence, matches, viewer } from "@/fixtures/demo";
import type { Match } from "@/lib/contracts";
import { fitParts, fitText, provisional } from "@/lib/fit";
import { nextSteps, type Standing } from "@/services/next-steps";
import { matchJob, rankMatches, roleProof } from "@/services/ranking";

const student = { path: null, evidence, preferences: { engagement: "internship" as const, cities: [], remoteOk: false, startFrom: null, minMonthlyMad: null } };
const confirmed = [...new Set(evidence.filter((e) => e.status === "confirmed").map((e) => e.skill))];
const score = (job: Partial<Match["job"]>, id = "x") => {
  const full = { ...matches[0].job, id, ...job };
  return matchJob(full, student, { visible: false, companyId: full.companyId, field: full.field }, "2026-12-23")!;
};

test("a listing that names no required skill gets no score, even when every task matches", () => {
  const thin = score({ requiredSkills: [], tasks: confirmed.slice(0, 2) }, "thin");
  expect(thin).toMatchObject({ insufficientDetail: true, fit: 0, band: 0 });
  expect(fitText(thin)).toBe("Not scored");
  expect(renderToStaticMarkup(<><FitNumber match={thin} /><FitBreakdown match={thin} /></>)).not.toMatch(/100|width/);
  const weak = score({ requiredSkills: ["kotlin"], tasks: [] }, "weak");
  expect(rankMatches([thin, weak, score({ requiredSkills: ["sql"], tasks: [] }, "ok")]).map((m) => m.job.id)).toEqual(["ok", "weak", "thin"]);
});

test("a score without a career path says it is provisional, and the parts are words, never fractions", () => {
  const open = score({ requiredSkills: [confirmed[0], "kotlin"], tasks: [] });
  expect(provisional(open)).toBe(true);
  expect(fitText(open)).toBe("Fit 50/100, provisional");
  expect(provisional(matches[0])).toBe(false);
  expect(fitParts(open).map((p) => p.text)).toEqual(["You haven't chosen one yet", "You show most of them", "The listing names no tasks", "You set no preference"]);
  expect(fitParts(open).map((p) => p.text).join()).not.toMatch(/\d/);
});

test("the proof names the student's own projects and never counts an unconfirmed skill", () => {
  const rows = [{ ...evidence[0], id: "a", projectId: "p", skill: "docker", status: "confirmed" as const }, { ...evidence[0], id: "b", projectId: "p", skill: "sql", status: "proposed" as const }];
  expect(roleProof({ requiredSkills: ["docker", "sql"], tasks: ["docker", "testing"] }, rows, [{ id: "p", name: "ft_transcendence" }])).toEqual({
    skills: [{ skill: "docker", projects: ["ft_transcendence"] }, { skill: "sql", projects: null }], tasks: [{ skill: "testing", projects: null }] });
});

const base: Standing = { projects: 2, confirmed: ["sql", "docker"], waiting: [], path: "Backend", points: null, matches, learn: [{ skill: "rest-api", jobIds: ["a", "b"] }], company: (id) => id };
test("next steps follow what the student really has, most blocking first", () => {
  const titles = (change: Partial<Standing>) => nextSteps({ ...base, ...change }).map((s) => s.title);
  expect(titles({ projects: 0, confirmed: [], matches: [], learn: [] })).toEqual(["Bring in your projects"]);
  expect(titles({ confirmed: [], matches: [] })).toEqual(["Confirm one skill you used yourself"]);
  expect(titles({ waiting: [{ name: "minishell", skills: ["c"] }] })[0]).toBe("Check the skills we found in minishell");
  expect(titles({ path: null, points: { title: "Backend", skills: ["sql"] } })[0]).toBe("Choose a career path");
  expect(titles({}).at(-1)).toBe("Practise REST API");
  expect(titles({}).length).toBeLessThanOrEqual(3);
  expect(nextSteps({ ...base, matches: [], learn: [] })).toEqual([]);
});

test("PROD-14 a role with a study condition is suggested like any other, its wording stays out, and an unscored one is never suggested", () => {
  const live = (change: Partial<Match>) => ({ ...matches[0], ...change, job: { ...matches[0].job, isFictional: false, educationText: "Bac+5 in telecom" } });
  const [step] = nextSteps({ ...base, matches: [live({})], learn: [] });
  expect(step.label).toBe("See why it fits");
  expect(step.why).not.toMatch(/Bac|study|employer/);
  expect(nextSteps({ ...base, matches: [live({ insufficientDetail: true })], learn: [] })).toEqual([]);
});

test("the agent starts every answer knowing the student, and reads the profile itself when that is missing", async () => {
  const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 1, text: 1, reasoning: undefined } };
  const model = () => new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: "text", text: "ok" }], finishReason: { unified: "stop", raw: undefined }, usage, warnings: [] }) });
  const brief = { careerPath: null, lookingFor: "internship" as const, cities: [], openToRemote: false, confirmedSkills: { Docker: ["ft_transcendence"] }, projectsWaitingForConfirmation: [], closestRoles: [], nextSteps: [{ title: "Choose a career path", why: "w", button: "b" }] };
  const question = "What should I do next?";
  const knowing = model(), blind = model();
  await createCareerAgent({ viewer, model: knowing, question, student: brief }).generate({ prompt: question });
  expect(JSON.stringify(knowing.doGenerateCalls[0].prompt)).toContain("ft_transcendence");
  expect(knowing.doGenerateCalls[0].toolChoice).toEqual({ type: "auto" });
  await createCareerAgent({ viewer, model: blind, question }).generate({ prompt: question }).catch(() => {}); // this model never calls a tool
  expect(blind.doGenerateCalls[0].toolChoice).toEqual({ type: "tool", toolName: "getProfileEvidence" });
});

test("questions about what to do are understood without AI", () => {
  for (const q of ["What should I do next?", "what's my next step", "where do I start", "Am I ready?"]) expect(interpret(q).action).toBe("next");
  expect(interpret("What should I learn next?").action).toBe("learning");
  expect(interpret("Help me get hired").action).toBe("plan");
});

test("answers read as paragraphs and lists, and HTML stays text", () => {
  const html = renderToStaticMarkup(<Prose text={"You fit **two** roles:\n- First\n- Second\n\n1. One\n<img src=x onerror=alert(1)>"} />);
  expect(html).toContain("<strong>two</strong>");
  expect(html.match(/<li>/g)).toHaveLength(3);
  expect(html).not.toContain("<img");
});

test("missing history is explained and never reads as a negative claim", () => {
  const hidden = [{ visible: false as const, companyId: "a", field: "backend" as const }];
  const html = renderToStaticMarkup(<><People1337 company="Test" isFictional={false} placements={hidden} stories={0} href="#stories" /><OthersEncountered companyId="test-company" stories={[]} isFictional={false} /></>);
  expect(html).toContain("Limited shared history");
  expect(html.replace(/<[^>]+>/g, " ")).not.toMatch(/\b0\b|no 1337|nobody/i);
  expect(renderToStaticMarkup(<OthersEncountered companyId="test-company" stories={null} isFictional={false} />)).toContain("didn&#x27;t load");
});
