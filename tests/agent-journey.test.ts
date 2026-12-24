import { beforeEach, expect, test, vi } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { POST } from "@/app/api/chat/route";
import { createCareerAgent } from "@/agent/career-agent";
import { interpret } from "@/agent/guided";
import { identity } from "@/services/identity";
import { evidence } from "@/services/evidence";
import { matching } from "@/services/matching";
import { community } from "@/services/community";
import { sourcePolicies } from "@/services/jobs";
import { matches, viewer, stories, companies, pathSuggestions, projects, evidence as fixtureEvidence } from "@/fixtures/demo";
import { SourcePolicy } from "@/lib/contracts";
import catalogue from "@/fixtures/jobs.json";

vi.mock("@/lib/model", () => ({ createModelFromEnv: () => null }));
vi.mock("@/services/jobs", () => ({ sourcePolicies: vi.fn() }));
vi.mock("@/services/preferences", async original => ({ ...await original<typeof import("@/services/preferences")>(), getPreferences: async () => ({ pathId: "backend", preferences: { engagement: "internship", cities: [], remoteOk: true, startFrom: null, minMonthlyMad: null } }) }));
const policy = SourcePolicy.parse(catalogue.sources[0]);
const context = { visibleJobIds: ["cedar-api","atlas-backend"], selected: null };
beforeEach(() => {
  vi.spyOn(identity, "getViewer").mockResolvedValue(viewer);
  vi.mocked(sourcePolicies).mockResolvedValue([policy]);
  vi.spyOn(matching,"findOpenings").mockResolvedValue(matches);
  vi.spyOn(matching,"explainMatch").mockImplementation(async (_,id) => {
    const match = matches.find(m => m.job.id === id);
    if (!match) throw Error("unavailable");
    return match;
  });
  vi.spyOn(community,"getCompany").mockImplementation(async (_,id) => companies.find(c => c.id === id)!);
  vi.spyOn(community,"getExperiences").mockResolvedValue(stories);
});
function ask(text:string, visibleJobIds:string[]=context.visibleJobIds) {
  return POST(new Request("http://localhost/api/chat", { method:"POST", body:JSON.stringify({
    messages:[{id:"user",role:"user",parts:[{type:"text",text}]}],context:{selected:null,visibleJobIds}
  }) }));
}
test("guided conversation preserves order, links approved sources, then drops withdrawn tips", async () => {
  const result = await (await ask("Prepare me for the second role")).text();
  expect(result).toContain("Guided mode");
  expect(result.indexOf('"toolName":"explainMatch"')).toBeGreaterThan(0);
  expect(result.indexOf('"toolName":"suggestPractice"')).toBeGreaterThan(result.indexOf('"toolName":"explainMatch"'));
  expect(result).toContain("/opportunities/atlas-backend#story-story-atlas");
  expect(result).toContain("SQL joins");
  vi.mocked(community.getExperiences).mockResolvedValue([]);
  const next = await (await ask("Prepare me for the second role")).text();
  expect(next).not.toContain("story-atlas");
  expect(next).not.toContain("SQL joins");
  expect(next).toContain("case and one failure case");
});
test("stale IDs fail closed and ambiguous references ask for clarification",async () => {
  expect((await ask("Explain the second role",["private"])).status).toBe(409);
  expect(await (await ask("Explain the second role",[])).text()).toContain("Which role");
  expect(matching.explainMatch).not.toHaveBeenCalled();
  const refreshed = await ask("Which roles fit me right now?",["expired-role"]);
  expect(await refreshed.text()).toContain('"toolName":"findOpenings"');
});
test("comparison, restricted data and refusal use only permitted reads", async () => {
  vi.mocked(sourcePolicies).mockResolvedValue([{...policy,allow:{...policy.allow,sendToModel:false}}]);
  const result = await (await ask("Compare the first two roles")).text();
  expect(result).not.toContain("Backend intern");
  expect(matching.explainMatch).toHaveBeenCalledTimes(2);
  expect(await (await ask("Apply for the first role")).text()).toContain("own confirmation");
  expect(matching.explainMatch).toHaveBeenCalledTimes(2);
});
test("real SDK executes two linked reads, even if the simulated model guesses a different job",async () => {
  const usage = { inputTokens: { total:1,noCache:1,cacheRead:undefined,cacheWrite:undefined },
    outputTokens: { total:1,text:1,reasoning:undefined } };
  const model = new MockLanguageModelV4({doGenerate:[
    ...["explainMatch","suggestPractice"].map(toolName => ({
      content:[{type:"tool-call" as const, toolCallId:toolName, toolName, input:JSON.stringify({jobId:"cedar-api"})}],
      finishReason:{unified:"tool-calls" as const,raw:undefined},usage,warnings:[],
    })),
    {content:[{type:"text",text:"Practise SQL."}],finishReason:{unified:"stop",raw:undefined},usage,warnings:[]},
  ]});
  const question="Prepare me for the second role";
  const result=await createCareerAgent({viewer,context,model,question}).generate({prompt:question});
  expect(result.steps).toHaveLength(3);
  expect(model.doGenerateCalls.map(c=>c.toolChoice)).toEqual([
    {type:"tool",toolName:"explainMatch"},{type:"tool",toolName:"suggestPractice"},{type:"none"},
  ]);
  expect(vi.mocked(matching.explainMatch).mock.calls.map(c=>c[1])).toEqual(["atlas-backend","atlas-backend"]);
  expect(JSON.stringify(model.doGenerateCalls[2].prompt)).toContain("#story-story-atlas");
});

test("a career plan asks for missing evidence and only proceeds to grounded practice after confirmation",async () => {
  vi.spyOn(identity,"listProjects").mockResolvedValue(projects);
  vi.spyOn(matching,"suggestPaths").mockResolvedValue(pathSuggestions);
  vi.spyOn(evidence,"listEvidence").mockResolvedValueOnce(fixtureEvidence.filter(e=>e.status==="proposed")).mockResolvedValue(fixtureEvidence);
  const cold=await (await ask("Help me get hired",[])).text();
  expect(cold).toContain("personally implement");
  expect(cold).not.toContain('"toolName":"findOpenings"');
  const ready=await (await ask("Help me get hired",[])).text();
  expect([...ready.matchAll(/"toolName":"(\w+)"/g)].map(m=>m[1])).toEqual([
    "getProfileEvidence","suggestPaths","findOpenings","explainMatch","suggestPractice",
  ]);
  expect(ready).toContain("/opportunities/atlas-backend");
  expect(ready).not.toContain("ev-sql");
});

test("configured SDK plan changes course based on confirmed evidence and pins the ranked role",async () => {
  vi.spyOn(identity,"listProjects").mockResolvedValue(projects);
  vi.spyOn(matching,"suggestPaths").mockResolvedValue(pathSuggestions);
  vi.spyOn(evidence,"listEvidence").mockResolvedValueOnce([]).mockResolvedValue(fixtureEvidence);
  const question="Help me get hired";
  for (const count of [2,5]) {
    const model = new MockLanguageModelV4({ doGenerate: async ({toolChoice}) => {
      const name = toolChoice?.type === "tool" ? toolChoice.toolName : null;
      return {
        content: name ? [{type:"tool-call",toolName:name,toolCallId:crypto.randomUUID(),input:"{}"}] : [{type:"text",text:"Next step"}],
        finishReason:{unified:name ? "tool-calls" : "stop",raw:undefined},
        usage:{inputTokens:{total:1,noCache:1,cacheRead:undefined,cacheWrite:undefined},outputTokens:{total:1,text:1,reasoning:undefined}},warnings:[],
      };
    }});
    const result = await createCareerAgent({viewer,model,context,question}).generate({prompt:question});
    expect(result.steps.flatMap(s=>s.toolResults.map(r=>r.toolName))).toEqual(
      ["getProfileEvidence","suggestPaths","findOpenings","explainMatch","suggestPractice"].slice(0,count));
    expect(result.text).toBe("Next step");
  }
  expect(vi.mocked(matching.explainMatch).mock.calls.map(c=>c[1])).toEqual(["atlas-backend","atlas-backend"]);
});

test.each([
  { question: "Which roles fit me?", sequence: ["findOpenings"] },
  { question: "Which direction should I explore?", sequence: ["careerRoles"] },
  { question: "What does a DevOps engineer do?", sequence: ["careerRoles"] },
])("M6: $question uses grounded tools", async ({question,sequence}) => {
  vi.spyOn(identity,"listProjects").mockResolvedValue(projects);
  vi.spyOn(evidence,"listEvidence").mockResolvedValue(fixtureEvidence);
  vi.spyOn(matching,"suggestPaths").mockResolvedValue(pathSuggestions);
  const model = new MockLanguageModelV4({ doGenerate: async ({ toolChoice }) => {
    const name = toolChoice?.type === "tool" ? toolChoice.toolName : null;
    return {
      content: name ? [{ type:"tool-call", toolName:name, toolCallId:crypto.randomUUID(), input:"{}" }]
        : [{ type:"text", text:"Current roles" }],
      finishReason:{ unified:name ? "tool-calls" : "stop", raw:undefined },
      usage:{ inputTokens:{ total:1,noCache:1,cacheRead:undefined,cacheWrite:undefined },
        outputTokens:{ total:1,text:1,reasoning:undefined } }, warnings:[],
    };
  }});
  const result = await createCareerAgent({viewer,model,context,question}).generate({prompt:question});
  expect(result.steps.flatMap(step => step.toolResults.map(r => r.toolName))).toEqual(sequence);
  expect(result.steps).toHaveLength(sequence.length + 1);
});

// Live bug, 23 Dec: the model picked the empty "42" source, so the chat said 0 roles while the page showed 9.
test.each([
  ["Which roles fit me right now?", undefined],
  ["Which roles fit my 42 projects?", undefined],
  ["Show 42 network roles", "42"],
])("%s: the student's words choose the source, not the model", async (question, scope) => {
  const model = new MockLanguageModelV4({ doGenerate: async ({ toolChoice }) => ({
    content: toolChoice?.type === "tool" ? [{ type:"tool-call", toolName:"findOpenings", toolCallId:"1", input:'{"scope":"42","sortByFitOnly":true}' }] : [{ type:"text", text:"Done" }],
    finishReason:{ unified: toolChoice?.type === "tool" ? "tool-calls" : "stop", raw:undefined },
    usage:{ inputTokens:{ total:1,noCache:1,cacheRead:undefined,cacheWrite:undefined }, outputTokens:{ total:1,text:1,reasoning:undefined } }, warnings:[],
  }) });
  vi.mocked(matching.findOpenings).mockClear();
  await createCareerAgent({ viewer, model, context, question }).generate({ prompt: question });
  expect(vi.mocked(matching.findOpenings).mock.calls[0][1]).toEqual({ scope, sortByFitOnly: false });
});

test.each(["Explain the second one", "Compare the first two roles"])("%s starts from the roles on the page", async (question) => {
  const model = new MockLanguageModelV4({ doGenerate: async ({ toolChoice }) => ({
    content: toolChoice?.type === "tool" ? [{ type:"tool-call", toolName:"explainMatch", toolCallId:"1", input:'{"ordinal":2}' }] : [{ type:"text", text:"Done" }],
    finishReason:{ unified: toolChoice?.type === "tool" ? "tool-calls" : "stop", raw:undefined }, usage:{ inputTokens:{ total:1,noCache:1,cacheRead:undefined,cacheWrite:undefined }, outputTokens:{ total:1,text:1,reasoning:undefined } }, warnings:[] }) });
  await createCareerAgent({ viewer, model, context, question }).generate({ prompt: question });
  expect(model.doGenerateCalls[0].toolChoice).toEqual({ type:"tool", toolName:"explainMatch" });
  expect(vi.mocked(matching.explainMatch).mock.lastCall?.[1]).toBe("atlas-backend");
});

test("a role question is answered without AI: what it is, the student's score with proof, and what to add", async () => {
  vi.spyOn(identity,"listProjects").mockResolvedValue(projects);
  vi.spyOn(evidence,"listEvidence").mockResolvedValue(fixtureEvidence);
  const one = await (await ask("What does a DevOps engineer do?", ["expired-role"])).text(); // a stale page never blocks it
  expect(one).toContain('"toolName":"careerRoles"');
  expect(one).toMatch(/Your score is \d+ out of 100/);
  expect(one).toContain("You show Docker (");
  expect(one).toContain("takes you to");
  const all = await (await ask("Which career should I explore?")).text();
  expect(all).toContain("closest to Backend developer");
  vi.mocked(evidence.listEvidence).mockResolvedValue([]);
  expect(await (await ask("Which career should I explore?")).text()).toContain("every role starts at 0");
});
test.each([
  ["What is the difference between a data analyst and a data engineer?", "role"], ["How do I move from backend to devops?", "role"], ["What am I missing to become a QA engineer?", "role"],
  ["Show all roles", "paths"], ["What can I become?", "paths"], ["Which roles fit me right now?", "find"], ["Find backend internships", "find"], ["What do interviewers ask for DevOps?", null],
  ["Prepare me for the backend role", "prepare"], ["Explain the second role", "explain"], ["What should I do next?", "next"], ["What should I learn next?", "learning"],
])("%s -> %s", (question, action) => { expect(interpret(question).action).toBe(action); });

test.each(["why do you think those fit me?", "whyyou think those fits me", "Which one is best?", "What am I missing?", "Compare them"])("follow-up %s uses one access check and never republishes the list", async question => {
  vi.mocked(matching.findOpenings).mockClear();
  const response = await ask(question);
  const stream = await response.text();
  expect(response.status).toBe(200);
  // The original order is Cedar then Atlas. Atlas wins on consented history within the band.
  expect(stream).toContain(question === "Which one is best?" ? "#2" : "#1");
  expect(stream).toContain("SQL");
  expect(stream).not.toContain("findOpenings");
  expect(stream).not.toContain("tool-output-available");
  expect(matching.findOpenings).toHaveBeenCalledTimes(1);
});

test("search then explanation cites confirmed project evidence without replaying client answers", async () => {
  vi.spyOn(identity,"listProjects").mockResolvedValue(projects);
  vi.spyOn(evidence,"listEvidence").mockResolvedValue(fixtureEvidence);
  const search = await (await ask("Find jobs based on my profile",[])).text();
  const payload = search.split("\n").find(line => line.includes('"tool-output-available"'))!;
  const visibleJobIds = JSON.parse(payload.slice(6)).output.openings.map((job: {jobId:string}) => job.jobId);
  const result = await POST(new Request("http://localhost/api/chat",{method:"POST",body:JSON.stringify({
    messages:[
      {id:"a",role:"user",parts:[{type:"text",text:"Find jobs based on my profile"}]},
      {id:"b",role:"assistant",parts:[{type:"text",text:"invented claim"}]},
      {id:"c",role:"user",parts:[{type:"text",text:"Why do you think those fit me?"}]},
    ],context:{selected:null,visibleJobIds}
  })}));
  const answer = await result.text();
  expect(answer).toContain(projects[0].name);
  expect(answer).not.toContain("invented claim");
  expect(answer).not.toContain("tool-output-available");
});

test("the shortlist keeps visible order and fails closed on withdrawal or source changes", async () => {
  const stream = await (await ask("Why those?")).text();
  expect(stream.indexOf("#1")).toBeLessThan(stream.indexOf("#2"));
  expect(stream.indexOf("1337 work history")).toBeGreaterThan(stream.indexOf("#2"));
  vi.mocked(sourcePolicies).mockResolvedValue([{...policy,allow:{...policy.allow,sendToModel:false}}]);
  const restricted = await (await ask("Why these jobs?")).text();
  expect(restricted).not.toContain("SQL");
  expect(restricted).toContain("Open this card");
  expect((await ask("Why those?",["withdrawn"])).status).toBe(409);
});

test("a remote refinement replaces stale IDs and filters the results", async () => {
  vi.mocked(matching.findOpenings).mockResolvedValue([matches[0],{...matches[1],job:{...matches[1].job,remote:"wider"}}]);
  const stream = await (await ask("Find remote jobs instead",["expired-role"])).text();
  expect(stream).toContain("findOpenings");
  expect(stream).toContain("cedar-api");
  expect(stream).not.toContain("atlas-backend");
});
