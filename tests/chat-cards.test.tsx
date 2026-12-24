import {renderToStaticMarkup} from "react-dom/server";
import {expect, test, vi} from "vitest";
import {openingIds, visibleOpeningIds, ToolResult} from "@/components/chat/results";

vi.mock("@/app/(app)/opportunities/labels",()=>({roleLabels:vi.fn()}));
vi.mock("@/app/(app)/paths/confirm",()=>({confirmPath:vi.fn()}));

const role = {
  jobId:"example", title:"Software intern", companyName:"Example Co", city:"Rabat",
  fit:69.6, isFictional:true, metSkills:["cpp","git"], missingSkills:["embedded"],
  lastCheckedAt:"2026-12-23T09:00:00Z", attribution:"Example source", eligibility:"needs-confirmation",
  applyUrl:"https://example.org/external",
};
const render=(openings:unknown[])=>renderToStaticMarkup(<ToolResult name="findOpenings" output={{openings}}/>);

test("shortlist cards link internally and keep the complete ranking for follow-ups",()=>{
  const openings = Array.from({length:16},(_,i)=>({...role, jobId:"job/"+i}));
  const html=render(openings);
  expect(visibleOpeningIds({openings},false)).toEqual(openings.slice(0,3).map(o=>o.jobId));
  expect(visibleOpeningIds({openings},true)).toEqual(openings.map(o=>o.jobId));
  expect(openingIds({openings})).toEqual(openings.map(o=>o.jobId));
  expect(html.match(/href="\/opportunities\/job%2F/g)).toHaveLength(3);
  expect(html).toContain("Show 13 more roles");
  expect(html.match(/Example source/g)).toHaveLength(1);
  for(const value of ["Software intern","Example Co · Rabat","69.6","Fictional","C++","Embedded systems","Check eligibility","2026-12-23"]) expect(html).toContain(value);
  expect(html).not.toContain(role.applyUrl);
});

test("restricted jobs retain safe fallback links and mixed sources stay attached",()=>{
  const html=render([{jobId:"restricted",fit:0},role,{...role,jobId:"second",attribution:"Other source"}]);
  expect(html).toContain('href="/opportunities/restricted?back=/agent"');
  expect(html).toContain("View role");
  expect(html).toContain("Example source");
  expect(html).toContain("Other source");
  expect(render([])).toContain("No offer matches");
  expect(render([{...role, fit:null}])).toContain("Not scored");
  expect(render([{fit:50}])).toBe("");
});
