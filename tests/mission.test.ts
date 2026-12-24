import { test, expect, vi, beforeEach } from "vitest";
import { education } from "@/lib/education";
import { updateMission } from "@/services/preferences";
import { requireIdentitySession } from "@/services/identity/session";
import { viewer } from "@/fixtures/demo";

vi.mock("@/services/identity/session", async original => ({
  ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn(),
}));
const upsert = vi.fn(async () => ({ error:null }));
const mission = {pathId:"backend", engagement:"internship", cities:["Rabat"], remoteOk:false,
  startFrom:null, minMonthlyMad:null, qualification:"none"};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireIdentitySession).mockResolvedValue({user:{id:viewer.userId}, client:{from:()=>({upsert})}} as never);
});

test("PROD-13 draft and cancel never overwrite the active search", async () => {
  const draft = {step:"review",mission};
  await updateMission(viewer,{action:"draft",draft});
  expect(upsert).toHaveBeenCalledWith({user_id:viewer.userId,mission_draft:draft},expect.anything());
  await updateMission(viewer,{action:"cancel"});
  expect(upsert).toHaveBeenLastCalledWith({user_id:viewer.userId,mission_draft:null},expect.anything());
  await updateMission(viewer,{action:"approve",mission});
  expect(upsert).toHaveBeenLastCalledWith(expect.objectContaining({user_id:viewer.userId,active_path_id:"backend",
    qualification:"none",mission_draft:null,mission_approved_at:expect.any(String)}),expect.anything());
});

test("current enrollment survives the draft and is written separately from a completed degree", async () => {
  const current = { ...mission, enrollment: "engineering-final" };
  await updateMission(viewer, { action:"approve", mission:current });
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ enrollment:"engineering-final", qualification:"none" }), expect.anything());
  await expect(updateMission(viewer,{action:"approve",mission:{ ...current,enrollment:"assumed" }})).rejects.toThrow();
});

test("mission validation rejects extra owner, invented fields and unsupported paths",async()=>{
  for (const invalid of [{user_id:"other"},{qualification:"assumed"},{pathId:"invented"},{cities:[" "]}]) {
    await expect(updateMission(viewer,{action:"approve",mission:{...mission,...invalid}})).rejects.toThrow();
  }
  expect(upsert).not.toHaveBeenCalled();
});

test("PROD-14 requires explicit evidence before excluding on degree grounds",()=>{
  for (const phrase of ["Bac+5 obligatoire","Master’s degree required","Bac + 5 exigé"]) {
    expect(education(phrase,"unknown").result).toBe("needs-confirmation");
    expect(education(phrase,"bachelor").result).toBe("excluded");
    expect(education(phrase,"master").result).toBe("eligible");
  }
  expect(education("Bachelor's degree required","bachelor").result).toBe("eligible");
  for (const phrase of [null,"Bac+5 souhaité","Self-taught candidates welcome","No degree required"])
    expect(education(phrase,"none").result).toBe("eligible");
  for (const phrase of ["Bac+5 ou expérience équivalente","Bac+3 or equivalent","Degree required","Master required except for apprentices"])
    expect(education(phrase,"none").result).toBe("needs-confirmation");
});
