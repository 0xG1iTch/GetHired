import { expect, test, vi } from "vitest";
import { confirmSuggestedPath } from "@/services/preferences";
import { requireIdentitySession } from "@/services/identity/session";
import { suggestPaths } from "@/services/paths";
import { viewer, pathSuggestions } from "@/fixtures/demo";
vi.mock("@/services/identity/session",async original=>({...await original<typeof import("@/services/identity/session")>(),requireIdentitySession:vi.fn()}));
vi.mock("@/services/paths",async original=>({...await original<typeof import("@/services/paths")>(),suggestPaths:vi.fn()}));

test("path confirmation rechecks current suggestions and updates only the signed-in owner's path",async()=>{
  const eq=vi.fn(()=>({select:()=>({maybeSingle:async()=>({data:{user_id:viewer.userId},error:null})})}));
  const update=vi.fn(()=>({eq}));
  vi.mocked(requireIdentitySession).mockResolvedValue({user:{id:viewer.userId},client:{from:()=>({update})}} as never);
  vi.mocked(suggestPaths).mockResolvedValueOnce([]).mockResolvedValue(pathSuggestions);
  await expect(confirmSuggestedPath(viewer,"backend")).rejects.toMatchObject({code:"invalid"});
  expect(update).not.toHaveBeenCalled();
  await confirmSuggestedPath(viewer,"backend");
  expect(update).toHaveBeenCalledWith({active_path_id:"backend"});
  expect(eq).toHaveBeenCalledWith("user_id",viewer.userId);
});
