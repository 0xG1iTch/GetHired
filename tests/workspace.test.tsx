import { ConversationProvider } from "@/components/chat/conversation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { evidence, matches, viewer, projects } from "@/fixtures/demo";
import { careerSummary, loadCareer } from "@/services/career";
import { careerPaths } from "@/services/paths";
import { workspace } from "@/services/workspace";
import type { Decision } from "@/lib/career";
import type { Match } from "@/lib/contracts";
import { Preparation } from "@/app/(app)/agent/preparation";
import { studyCondition } from "@/lib/listing";
import { StudyNote } from "@/components/opportunities/study-note";
import { inquiry, opportunityAdvice } from "@/lib/opportunity-advice";
import AgentPage from "@/app/(app)/agent/page";

vi.mock("@/app/(app)/viewer", () => ({ requireViewer: async () => viewer }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: async () => [] }));
vi.mock("@/services/career", { spy: true });
vi.mock("@/services/companies", () => ({ listCompanies: async () => [] }));
vi.mock("@/services/evidence", async original => ({ ...await original<typeof import("@/services/evidence")>(), skillBoard: async () => [] }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/agent" }));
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
  expect(html).not.toContain("Apply to these");
  expect(html).toContain("2 to consider");
  expect(html).toContain("My shortlist (2)");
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

test("action order, education review and tracking use the same roles without hiding a listing", () => {
  const sample = matches[0];
  const base = { ...sample, fit:85, insufficientDetail:false, eligibility:"eligible" as const, experience:null,
    met:[{skill:"python", evidenceIds:["p"]}], missing:[], parts:{...sample.parts, path:1, preferences:1},
    job:{...sample.job, educationText:null, minYears:null, requiredSkills:["python"]} };
  const ready = { ...base, job:{...base.job, id:"ready"} };
  const ask = { ...base, job:{...base.job, id:"ask", educationText:"Bac+5"} };
  const prepare = { ...base, job:{...base.job,id:"prep", requiredSkills:["python","docker"]}, missing:["docker"] };
  const skip = {...prepare, met:[], missing:["python","docker"], job:{...prepare.job,id:"skip"}};
  const result = workspace(snapshot([], [skip,prepare,ask,ready]));
  expect(result.shortlist.map(s=>s.advice.kind)).toEqual(["apply","investigate","prepare","skip"]);
  expect(result.summaryStats.counts).toEqual({apply:1, investigate:1, prepare:1, skip:1});
  expect(result.shortlist[1].match.fit).toBe(85);
  const rejected = workspace(snapshot([{jobId:"ready",stage:"rejected",followUp:null}], [ready,ask]));
  expect(rejected.summaryStats.rejected).toBe(true);
  expect(rejected.shortlist.map(s=>s.role.jobId)).toEqual(["ask"]);
});

test("monitor only accessible active employers without another priority role", () => {
  const tracked = [entry(0,"applied")];
  const result = workspace(snapshot(tracked,[matches[0]]));
  expect(result.summaryStats.monitoring.map(c=>c.id)).toEqual([matches[0].job.companyId]);
  expect(workspace(snapshot(tracked,[])).summaryStats.monitoring).toEqual([]);
  expect(workspace(snapshot([entry(0,"withdrawn")])).summaryStats.monitoring).toEqual([]);
});

test("a study requirement prompts a question, never automatic disqualification or an application", () => {
  const m = matches[0];
  const match = {...m, job:{...m.job, educationText:"Bac+5 required"}};
  const advice = opportunityAdvice(match);
  expect(advice.kind).toBe("investigate");
  const html = renderToStaticMarkup(<Preparation offer={{match,advice,shown:[],gain:null}}/>);
  expect(html).toContain("Bac+5 required");
  expect(html).toContain("Editable employer question");
  expect(html).not.toContain("Application draft en");
});
test("missing details, experience and uncertain terms do not trigger apply now", () => {
  const m = matches[0];
  const complete = {...m, fit:80, eligibility:"eligible" as const, missing:[],
    parts:{...m.parts, preferences:1, path:1},job:{...m.job,educationText:null,minYears:null},experience:null};
  const advice = opportunityAdvice(complete);
  expect(advice.kind).toBe("apply");
  for (const change of [{insufficientDetail:true},{experience:{asked:3,have:1,limit:40}},
    {parts:{...complete.parts,preferences:0.5}},{eligibility:"needs-confirmation" as const}]) {
    expect(opportunityAdvice({...complete,...change}).kind).toBe("investigate");
  }
  const html = renderToStaticMarkup(<Preparation offer={{match:complete,advice,shown:[],gain:null}}/>);
  expect(html).toContain("Application draft en");
  expect(html).toContain("Application draft fr");
  expect(html).toContain("Nothing has been sent");
});


test("new students with confirmed evidence can launch a search from the direction comparison", async () => {
  const state = snapshot();
  state.choice.approved = false;
  state.rows = state.rows.filter(r=>r.status==="confirmed");
  vi.mocked(loadCareer).mockResolvedValueOnce(state);
  const html = renderToStaticMarkup(<ConversationProvider>{await AgentPage()}</ConversationProvider>);
  expect(html).toContain("Start my search");
  expect(html).toContain('id="assistant-input"'); // the chat stays usable during the setup (UX-110)
  expect(html).toContain("Edit location, dates or pay");
  expect(html.indexOf("Start my search")).toBeLessThan(html.indexOf("Other directions"));
  expect(html).toContain("On the job");
  expect(html).toContain("Your closest");
  expect(html).toContain("You show");
});

test.each([
  ["Bachelor’s degree or equivalent practical experience.", "equivalent experience"],
  ["Bac+5 ou expérience équivalente.", "equivalent experience"],
  ["Étudiant en dernière année.", "enrolment"],
  ["Currently enrolled in a degree program.", "enrolment"],
  ["Bac + 5 obligatoire.", "alternative"],
])("keeps the exact requirement visible and gives a tailored question for %s", (text, keyword) => {
  const educationText = studyCondition("Build APIs. " + text);
  expect(educationText).toBe(text);
  const match = {...matches[0], job:{...matches[0].job, educationText}};
  expect(opportunityAdvice(match).kind).toBe("investigate");
  expect(inquiry(match)).toContain(keyword);
  expect(renderToStaticMarkup(<StudyNote text={text}/>)).toContain(text);
});
test("missing wording and technical phrases do not imply a degree", () => {
  expect(studyCondition("Master data management. A high degree of autonomy.")).toBe("");
  expect(renderToStaticMarkup(<StudyNote text={null}/>)).toContain("Check the original listing");
});
