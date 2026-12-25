import { afterEach, expect, test, vi } from "vitest";
import { CareerChange } from "@/lib/career";
import { SourcePolicy } from "@/lib/contracts";
import { matches, evidence, viewer } from "@/fixtures/demo";
import catalogue from "@/fixtures/jobs.json";
import { careerSummary } from "@/services/career";
import { careerPaths } from "@/services/paths";
import { matchJob } from "@/services/ranking";
import { offerAccess } from "@/sources/offer-access";
import { brief } from "@/agent/career-brief";
import { whyNext } from "@/lib/career";
import { skillLabel, skillsShownBy } from "@/lib/skills";
import { interpret } from "@/agent/guided";
import { identity } from "@/services/identity";
import { GET, POST } from "@/app/api/career/route";
import { modelOpenings } from "@/services/agent-reads";
import { matching } from "@/services/matching";
import * as jobs from "@/services/jobs";

const student = { path:careerPaths[0], evidence, preferences:{
  cities:[], engagement:"internship" as const, remoteOk:true, minMonthlyMad:null, startFrom:null,
}};
const today = "2026-12-23";
const goal = { skill:"sql", targetDay:"2027-01-10" };
const policy = SourcePolicy.parse({ ...catalogue.sources[0], scope:"42", isFictional:false, id:"intra-offers", retentionDays:1 });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test("explicit skills take priority until confirmed, with matching source IDs", () => {
  const summary = careerSummary(matches,[],goal,student,today);
  expect(summary.goalMet).toBe(false);
  expect(summary.plan[0].skill).toBe("sql");
  expect(summary.plan[0].sources.length).toBeGreaterThan(0);
  const done = careerSummary(matches,[],goal,{...student,evidence:evidence.map(e => ({...e,status:"confirmed"}))},today);
  expect(done.goalMet).toBe(true);
  expect(done.plan.some(s => s.skill === "sql")).toBe(false);
});

test("the first skill says why it comes first: a goal, then an offer they track, then the offers that ask for it", () => {
  const plain = careerSummary(matches,[],null,student,today).plan[0];
  expect(plain.why).toBeUndefined();
  expect(whyNext(plain)).toMatch(/live offers? asks? for it|of your live offers ask for it/);
  const tracked = matches.find(m => !m.insufficientDetail && m.missing.length)!;
  const first = careerSummary(matches,[{ jobId:tracked.job.id, stage:"saved", followUp:null }],null,student,today).plan[0];
  expect([...tracked.job.requiredSkills,...tracked.job.tasks]).toContain(first.skill);
  expect(whyNext(first)).toContain("An offer you track");
  expect(whyNext(careerSummary(matches,[],goal,student,today).plan[0])).toContain("You chose it as your priority");
});

test("two skills that help a tracked offer equally: the one more offers ask for comes first, not the alphabet", () => {
  const base = matches.find(m => !m.insufficientDetail)!;
  const offer = (id: string, requiredSkills: string[]) => matchJob({...base.job,id,requiredSkills,tasks:[]},student,{visible:false,companyId:base.job.companyId,field:base.job.field},today)!;
  const list = [offer("tracked",["ci-cd","java"]),offer("other",["java"])];
  const plan = careerSummary(list,[{ jobId:"tracked", stage:"saved", followUp:null }],null,student,today).plan;
  expect(plan.map(p => p.skill)).toEqual(["java","ci-cd"]);
  expect(whyNext(plan[0])).toContain("An offer you track and 1 more ask for it");
});

test("the reason names the two things that move a skill up: the path, and an offer they just tracked", () => {
  const base = matches.find(m => !m.insufficientDetail)!, needed = [...student.path!.coreSkills,...student.path!.tasks];
  const [first, second] = needed.filter(s => !student.evidence.some(e => skillsShownBy(e.skill).includes(s)));
  const offer = (id: string, requiredSkills: string[]) => matchJob({...base.job,id,requiredSkills,tasks:[]},student,{visible:false,companyId:base.job.companyId,field:base.job.field},today)!;
  const list = [offer("a",[first]),offer("b",[first]),offer("tracked",[second,"sap"])];
  const before = careerSummary(list,[],null,student,today).plan, after = careerSummary(list,[{ jobId:"tracked", stage:"saved", followUp:null }],null,student,today).plan;
  expect([before[0].skill, after[0].skill]).toEqual([first, second]);
  expect(whyNext(before[0])).toContain("your path needs it");
  expect(whyNext(before[0])).not.toContain("Before you tracked");
  expect(whyNext(after[0])).toContain(`Before you tracked that offer, ${skillLabel(first)} came first.`);
  expect(whyNext(after.find(p => p.skill === "sap")!)).not.toContain("path");
});

test("unseen recommendations exclude dismissed, seen and tracked roles, with due reminders only for active applications", () => {
  const initial = careerSummary(matches,[],null,student,today);
  expect(initial.recommendations[0].matched).toContain("http");
  const summary = careerSummary(matches,[
    { jobId:matches[0].job.id, stage:"dismissed", followUp:null },
    { jobId:matches[1].job.id, stage:"seen", followUp:null },
    { jobId:matches[2].job.id, stage:"interview", followUp:today },
    { jobId:"expired", stage:"rejected", followUp:null },
  ],null,student,today);
  expect(summary.recommendations).toEqual([]);
  expect(summary.applications[0].due).toBe(true);
  expect(summary.applications[1]).toMatchObject({ due:false,role:null,next:null });
  expect(brief({...summary,practice:null},"tracking")).toContain("Due " + today);
  const lesson = brief({...summary,practice:null},"learning");
  expect(lesson).toMatch(/^\*\*Learn .+ next\.\*\*/m); // the answer comes first, then one week only
  expect(lesson.match(/This week/g)).toHaveLength(1);
  expect(summary.plan.flatMap(p => p.sources.map(s => s.jobId))).not.toContain(matches[0].job.id);
});

test("invalid updates, impersonation and automatic applications are refused", async () => {
  const decision = { jobId:viewer.userId, stage:"rejected", followUp:today };
  for (const raw of [{action:"goal",goal,userId:viewer.userId},{action:"track",decision},{action:"apply"},{action:"track",decision:{...decision,stage:"applied",followUp:"2026-02-31"}}])
    expect(CareerChange.safeParse(raw).success).toBe(false);
  expect(interpret("apply to new jobs").action).toBe("refuse");
  vi.spyOn(identity,"getViewer").mockResolvedValue(null);
  expect((await GET()).status).toBe(401);
  expect((await POST(new Request("https://example.com"))).status).toBe(401);
});

test.each([["my action plan","learning"],["What should I learn next?","learning"],["what do you remember","memory"],["new jobs","updates"],["my applications","tracking"]])("guided workflow for %s", (query,intent) => {
  expect(interpret(query).action).toBe(intent);
});

test("restricted jobs cannot leak through company or next-skill results", async () => {
  vi.spyOn(matching,"findOpenings").mockResolvedValue(matches);
  vi.spyOn(jobs,"sourcePolicies").mockResolvedValue([{ ...policy,id:matches[0].job.sourceId,allow:{...policy.allow,sendToModel:false} }]);
  const result = await modelOpenings(viewer,{});
  expect(result.companies).toEqual([]);
  expect(result.nextSkills).toEqual([]);
  expect(JSON.stringify(result)).not.toContain(matches[0].job.title);
});

test("42 offer access is denied by default and never retains raw content",async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json([{id:7,description:"private"},{id:7}]))
    .mockResolvedValueOnce(Response.json([{id:"bad"}])).mockResolvedValueOnce(new Response(null,{status:403}));
  vi.stubGlobal("fetch",fetcher);
  expect(await offerAccess("fictional",{...policy,allow:{...policy.allow,store:false}})).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
  expect(await offerAccess("fictional",policy)).toEqual(["7"]);
  expect(await offerAccess("fictional",policy)).toEqual([]);
  expect(await offerAccess("fictional",policy)).toEqual([]);
});
