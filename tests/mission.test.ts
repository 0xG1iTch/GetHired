import { test, expect, vi, beforeEach } from "vitest";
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

test("mission validation rejects extra owner, invented fields and unsupported paths",async()=>{
  for (const invalid of [{user_id:"other"},{qualification:"assumed"},{pathId:"invented"},{cities:[" "]}]) {
    await expect(updateMission(viewer,{action:"approve",mission:{...mission,...invalid}})).rejects.toThrow();
  }
  expect(upsert).not.toHaveBeenCalled();
});
