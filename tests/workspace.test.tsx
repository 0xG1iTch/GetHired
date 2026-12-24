import { ConversationProvider } from "@/components/chat/conversation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { evidence, matches, viewer, projects } from "@/fixtures/demo";
import { careerSummary, loadCareer } from "@/services/career";
import { careerPaths } from "@/services/paths";
import { workspace } from "@/services/workspace";
import type { Decision } from "@/lib/career";
import type { Match } from "@/lib/contracts";
import AgentPage from "@/app/(app)/agent/page";

vi.mock("@/app/(app)/viewer", () => ({ requireViewer: async () => viewer }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: async () => [] }));
vi.mock("@/services/career", { spy: true });
vi.mock("@/services/companies", () => ({ listCompanies: async () => [] }));
vi.mock("@/services/evidence", async original => ({ ...await original<typeof import("@/services/evidence")>(), skillBoard: async () => [] }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/chat/page-context", () => ({
  PageContext: ({ visibleJobIds }: { visibleJobIds: string[] }) => <output>{visibleJobIds.join(",")}</output>,
  usePageContext: () => ({ visibleJobIds: [], selected: null }),
}));

const student = { path: careerPaths[0], evidence, preferences: {
  cities: ["Rabat"], engagement: "internship" as const, remoteOk: true, minMonthlyMad: null, startFrom: null,
}};
const today = "2026-12-23";
function snapshot(decisions: Decision[] = [], roles: Match[] = matches) {
  return { summary: careerSummary(roles, decisions, null, student, today),
    hasEvidence: true, matches: roles, decisions, rows:evidence, projects, feedback:[],
    choice:{pathId:"backend", approved:true, preferences: student.preferences} };
}
const entry = (index: number, stage: Decision["stage"], followUp: string | null = null) =>
  ({ jobId: matches[index].job.id, stage, followUp });

test("interview, due reminder and discovery take turns as stages change", () => {
  const due = entry(0, "applied", today);
  const interview = entry(1, "interview");
  expect(workspace(snapshot([due, interview])).action.href).toContain(interview.jobId + "?back=/agent#practice");
  const done = entry(1, "accepted");
  expect(workspace(snapshot([due, done])).action.kind).toBe("follow-up");
  const updated = workspace(snapshot([entry(0, "applied", "2026-12-24"), done]));
  expect(updated.action.kind).toBe("investigate");
  expect(updated.shortlist.map(s => s.role.jobId)).toEqual([matches[2].job.id]);
});

test("inaccessible listings keep private reminders without exposing the role", () => {
  const brief = workspace(snapshot([entry(0, "applied", today)], []));
  expect(brief.action.detail).toContain("Listing unavailable");
  expect(brief.action.detail).not.toContain(matches[0].job.title);
});

test("no evidence, no path and empty searches receive distinct next steps", () => {
  const state = snapshot([], []);
  expect(workspace({ ...state, hasEvidence: false }).action.href).toBe("/settings/projects");
  expect(workspace({ ...state, summary: { ...state.summary, path: null } }).action.href).toBe("/roadmap");
  expect(workspace(state).action.kind).toBe("search");
});

test("PROD-14 a role that names a degree is recommended like any other, until it is dismissed", () => {
  const role: Match = { ...matches[0], job: { ...matches[0].job, educationText: "Bac+5 required" } };
  const result = workspace(snapshot([], [role]));
  expect(result.shortlist.map(s => s.match)).toEqual([role]);
  expect(result.action.kind).toBe("investigate");
  expect(result.action.detail).not.toMatch(/Bac|study|degree/);
  expect(workspace(snapshot([entry(0, "dismissed")], [role])).shortlist).toEqual([]);
});

test("the authenticated home renders a briefing and passes only the numbered roles to chat", async () => {
  const state = snapshot([entry(0, "dismissed")]);
  vi.mocked(loadCareer).mockResolvedValueOnce(state);
  const html = renderToStaticMarkup(<ConversationProvider>{await AgentPage()}</ConversationProvider>);
  expect(loadCareer).toHaveBeenCalledWith(viewer, undefined, true);
  expect(html).toContain("Apply to these <em>2 first.</em>"); // several roles, never only one
  expect(html.match(/>See why</g)?.length).toBeGreaterThanOrEqual(2);
  expect(html).toContain("Fictional");
  expect(html).toContain("<output>" + matches.slice(1).map(m => m.job.id).join(",") + "</output>");
  expect(html).toContain("Ask about your next step");
  expect(html).not.toContain(matches[0].job.id);
});

test("with live offers that all name a degree, they are recommended, the plan helps and demo roles stay out", () => {
  const live = matches.slice(0, 2).map(m => ({ ...m, job: { ...m.job, id: "live-" + m.job.id, isFictional: false, educationText: "Bac+5 required" } }));
  const state = snapshot([], [...matches, ...live]);
  const result = workspace(state);
  expect(result.shortlist.map(s => s.match.job.id)).toEqual(live.map(m => m.job.id));
  expect(state.summary.plan.length).toBeGreaterThan(0);
});
