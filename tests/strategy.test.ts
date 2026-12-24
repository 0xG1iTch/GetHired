import { test, expect } from "vitest";
import { matches, evidence } from "@/fixtures/demo";
import { education } from "@/lib/education";
import { Job, type Evidence } from "@/lib/contracts";
import { assess, checks, prioritize, relevantMatch } from "@/services/strategy";
import { matchJob, rankMatches } from "@/services/ranking";
import { careerPaths } from "@/services/paths";
import catalogue from "@/sources/employer-careers.json";

const prefs = { engagement: "internship" as const, cities: ["Casablanca"], remoteOk: true, startFrom: "2027-01-01", minMonthlyMad: null };
const rows = (skills: string[]): Evidence[] => skills.map(skill => ({
  skill, projectId: "demo", status: "confirmed", id: skill, claim: "", sourceRef: "student-reported",
}));

test("PROD-14 enrollment and degree are independent and ambiguous clauses stay visible", () => {
  const phrase = "Final-year engineering or master's student (Bac+5)";
  expect(education(phrase, "master").result).toBe("needs-confirmation");
  expect(education(phrase, "none", "engineering-final").result).toBe("eligible");
  expect(education(phrase, "none", "other").result).toBe("needs-confirmation");
  expect(education(phrase, "master", "none").result).toBe("excluded");
  expect(education(phrase + ", fluent French and professional English", "master", "masters-final").result).toBe("needs-confirmation");
  expect(education("Master's student in computer science or equivalent", "none", "other").result).toBe("needs-confirmation");
});

test("technical proof uses confirmed tasks, transferable skills and independent responsibilities", () => {
  const m = { ...matches[0], job: { ...matches[0].job, tasks: ["testing"], preferredSkills: ["react"] } };
  const proof = rows(["test-automation","nextjs"]);
  const a = assess(m, [...proof, ...evidence.filter(e => e.status === "proposed")], [], prefs, null);
  expect(a).toMatchObject({tasks:["testing"], preferred:["react"], projectCount:1, combined:true});
  expect(assess(m,[proof[0],proof[0]],[],prefs,null).combined).toBe(false);
  expect(assess(m,proof.map(e => ({...e,status:"rejected"})),[],prefs,null).projectCount).toBe(0);
});

test("strategy respects feedback, field work, preference conflicts, placement bands and fit only", () => {
  const first = matches[1], second = { ...first, job: {...first.job, id:"second"}, fit:83 };
  const work = [{ field:first.job.field, startedWork:true, kind:"work" as const, companyFictional:false }];
  const experienced = { ...second, assessment:assess(second, [], work, prefs, null) };
  expect(assess(first,[],[{...work[0],kind:"application"}],prefs,null).fieldExperience).toBe(false);
  expect(prioritize([first,experienced], new Set())[0]).toBe(experienced);
  expect(prioritize([first,experienced], new Set(),true)[0]).toBe(first);
  expect(prioritize([first,experienced], new Set(["second"]))).toEqual([first]);
  expect(prioritize([first,matches[0]], new Set())[0]).toBe(matches[0]);
  const issue = assess(first,[],[],{...prefs,cities:["Rabat"]},null);
  expect(checks({...first,assessment:issue})).toContain("Outside your preferred locations");
  expect(relevantMatch({...first,met:[]})).toBe(false);
  expect(relevantMatch({...first,fit:12})).toBe(false);
});

test("same employer catalogue, different project skills, different shortlists", () => {
  function shortlist(skills: string[]) {
    const student = { path:careerPaths.find(p => p.id === "backend")!, evidence:rows(skills), preferences:prefs };
    const result = catalogue.flatMap(raw => {
      const job = Job.parse(raw);
      const m = matchJob(job,student,{visible:false,companyId:job.companyId,field:job.field},"2026-12-24");
      const condition = education(job.educationText,"none","engineering-final");
      return m && condition.result !== "excluded" ? [{...m,eligibility:condition.result}] : [];
    });
    return prioritize(rankMatches(result), new Set());
  }
  const embedded = shortlist(["cpp","linux","git"]);
  expect(embedded[0].job.title).toContain("Embedded");
  expect(embedded[0].eligibility).toBe("eligible");
  expect(shortlist(["angular","typescript","javascript","css","rest-api"])[0].job.title).toContain("Angular");
  expect(shortlist([])).toEqual([]);
});
