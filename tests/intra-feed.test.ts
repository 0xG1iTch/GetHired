import { expect, test, vi } from "vitest";
import { viewer, matches } from "@/fixtures/demo";
import { intraStatus, jobRow, listJobs } from "@/services/jobs";
import { requireIdentitySession } from "@/services/identity/session";
import { getServerEnv } from "@/lib/env";

vi.mock("@/lib/env", () => ({ getServerEnv: vi.fn() }));
vi.mock("@/services/identity/session", async original => ({
  ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn(),
}));

test("worldwide Intra listings require a connection, source approval and a visible database row", async () => {
  const source = { id:"intra-offers", name:"Test Intra", scope:"42", is_fictional:false,
    allow_retrieve:true, allow_display:true, allow_store:true, allow_rank:true, allow_send_to_model:false,
    permission_ref:"test-only", attribution:"Test", reviewed_on:"2026-12-01", retention_days:1 };
  const job = { ...matches[0].job, sourceId:source.id, country:"FR", city:"Paris", isFictional:false,
    expiresOn:null, lastCheckedAt:new Date().toISOString() };
  const row = {...jobRow(job),id:job.id};
  let connected = true, visible = true;
  const client = {from(table:string) {
    if (table === "provider_identities") return {select:()=>({
      eq(){return this}, maybeSingle:()=>({data:connected ? {id:"student"} : null,error:null}),
    })};
    return {select:()=>({data:table === "sources" ? [source] : visible ? [row] : [],error:null})};
  }};
  vi.mocked(requireIdentitySession).mockResolvedValue({client,user:{id:viewer.userId}} as never);
  vi.mocked(getServerEnv).mockReturnValue({FORTYTWO_OFFERS_ENABLED:"true"});
  expect(intraStatus([])).toBe("policy");
  expect(await listJobs(viewer)).toHaveLength(1);
  expect(await listJobs(viewer,"42")).toMatchObject([{city:"Paris"}]);
  expect(await listJobs(viewer,"morocco")).toEqual([]);
  connected=false;
  expect(await listJobs(viewer)).toEqual([]);
  connected=true; visible=false;
  expect(await listJobs(viewer)).toEqual([]);
  visible=true; source.allow_display=false;
  expect(await listJobs(viewer)).toEqual([]);
  source.allow_display=true;
  vi.mocked(getServerEnv).mockReturnValue({FORTYTWO_OFFERS_ENABLED:"false"});
  expect(intraStatus([])).toBe("off");
  expect(await listJobs(viewer)).toEqual([]);
});
