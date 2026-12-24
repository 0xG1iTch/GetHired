import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as start } from "@/app/api/connect/42/route";
import { GET as callback } from "@/app/api/connect/42/callback/route";
import { POST } from "@/app/api/connect/42/live/route";
import { identity } from "@/services/identity";
import { requireIdentitySession } from "@/services/identity/session";
import { viewer } from "@/fixtures/demo";

const origin = "https://gethired.test";
vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ APP_URL: "https://gethired.test",
  FORTYTWO_CLIENT_ID: "client", FORTYTWO_CLIENT_SECRET: "secret", FORTYTWO_OFFERS_ENABLED: process.env.FORTYTWO_OFFERS_ENABLED }) }));
vi.mock("@/services/identity/session", async original => ({
  ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn(),
}));
const from = vi.fn(() => ({ select: () => ({
  eq(){return this}, maybeSingle: () => ({data:{provider_user_id:"42"},error:null}),
}) }));
const api = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(identity, "getViewer").mockResolvedValue({...viewer,has42:true});
  vi.mocked(requireIdentitySession).mockResolvedValue({client:{from},user:{id:viewer.userId}} as never);
  vi.stubGlobal("fetch",api);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
async function request() {
  const auth = await start(new NextRequest(origin + "/api/connect/42?from=live42"));
  const state = new URL(auth.headers.get("location")!).searchParams.get("state");
  const req = new NextRequest(origin + "/api/connect/42/callback?code=test&state=" + state);
  req.cookies.set("gethired-intra", auth.cookies.get("gethired-intra")!.value);
  const redirect = await callback(req);
  expect(redirect.headers.get("location")).toBe(origin + "/opportunities?scope=42&intra=read");
  expect(redirect.headers.get("set-cookie")).toContain("HttpOnly");
  const post = new NextRequest(origin + "/api/connect/42/live",{method:"POST",headers:{origin}});
  post.cookies.set("intra-read",redirect.cookies.get("intra-read")!.value);
  return post;
}
test.each([undefined, "false"])("OAuth loads unmapped offers with legacy flag %s and drops private data", async flag => {
  vi.stubEnv("FORTYTWO_OFFERS_ENABLED", flag);
  api.mockResolvedValueOnce(Response.json({access_token:"private"})).mockResolvedValueOnce(Response.json({id:42}))
    .mockResolvedValueOnce(Response.json([{id:3,company_id:999,title:"Engineer",contract_type:"stage",email:"private",big_description:"private"},
      {id:4,title:"Old",invalid_at:"2000-01-01"},{id:3,title:"Duplicate"}]));
  const res = await POST(await request());
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual([{id:3,title:"Engineer",kind:"Internship"}]);
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect(res.cookies.get("intra-read")?.value).toBe("");
  expect(from.mock.calls).toEqual([["provider_identities"]]);
  expect(api.mock.calls[2][0]).toContain("https://api.intra.42.fr/v2/offers?");
  expect(api.mock.calls[2][1]).toMatchObject({headers:{Authorization:"Bearer private"},cache:"no-store"});
});
test("a different 42 account cannot load listings", async () => {
  api.mockResolvedValueOnce(Response.json({access_token:"private"})).mockResolvedValueOnce(Response.json({id:7}));
  expect((await POST(await request())).status).toBe(403);
  expect(api).toHaveBeenCalledTimes(2);
});
test.each(["expired","other user","cross-origin"])("rejects %s before exchanging a code",async reason => {
  const req = await request();
  const ticket = JSON.parse(req.cookies.get("intra-read")!.value);
  if (reason === "expired") ticket.issuedAt -= 100000;
  if (reason === "other user") ticket.userId = "11111111-2222-4333-8444-555555555555";
  if (reason === "cross-origin") req.headers.set("origin","https://example.org");
  req.cookies.set("intra-read",JSON.stringify(ticket));
  expect((await POST(req)).ok).toBe(false);
  expect(api).not.toHaveBeenCalled();
});
