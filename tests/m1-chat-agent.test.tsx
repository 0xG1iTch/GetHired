import { ConversationProvider } from "@/components/chat/conversation";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createReadTools, findOpeningsInputSchema } from "@/agent/tools";
import { POST } from "@/app/api/chat/route";
import { ChatPanel } from "@/components/chat/chat-panel";
import { identity } from "@/services/identity";
import { matching } from "@/services/matching";
import { sourcePolicies } from "@/services/jobs";
import { rankMatches } from "@/services/ranking";
import catalogue from "@/fixtures/jobs.json";
import { SourcePolicy } from "@/lib/contracts";
import { viewer, matches } from "@/fixtures/demo";

vi.mock("@/services/jobs", () => ({ sourcePolicies: vi.fn() }));
beforeEach(() => {
  vi.spyOn(matching, "findOpenings").mockImplementation(async (_v, opts) => opts?.scope === "42" ? [] : rankMatches(matches, { fitOnly: opts?.sortByFitOnly }));
  vi.mocked(sourcePolicies).mockResolvedValue(catalogue.sources.map(s => SourcePolicy.parse(s)));
});
describe("M1 read-only agent tool (ARCH-16, ARCH-23, ARCH-28)", () => {
  test("rejects unknown arguments and invalid scopes", () => {
    expect(findOpeningsInputSchema.safeParse({ scope: "mars" }).success).toBe(false);
    expect(findOpeningsInputSchema.safeParse({ deleteAll: true }).success).toBe(false);
    expect(findOpeningsInputSchema.safeParse({ scope: "morocco", sortByFitOnly: true }).success).toBe(true);
  });

  test("returns openings from the shared matching service without leaking suppressed counts", async () => {
    const tools = createReadTools(viewer);
    const execute = tools.findOpenings.execute;
    if (!execute) throw new Error("findOpenings.execute is missing");

    const defaultResult = await execute({}, { toolCallId: "tc-1", messages: [], context: {} });
    expect("openings" in defaultResult).toBe(true);
    if (!("openings" in defaultResult)) return;

    expect(defaultResult.openings.map((o) => o.jobId)).toEqual([
      "atlas-backend",
      "cedar-api",
      "north-backend",
    ]);

    const cedar = defaultResult.openings.find((o) => o.jobId === "cedar-api");
    expect(cedar?.placement?.visible).toBe(false);
    expect(cedar?.placement && "count" in cedar.placement).toBe(false);

    const fitOnlyResult = await execute({ sortByFitOnly: true }, { toolCallId: "tc-2", messages: [], context: {} });
    expect("openings" in fitOnlyResult).toBe(true);
    if (!("openings" in fitOnlyResult)) return;
    expect(fitOnlyResult.openings.map((o) => o.jobId)).toEqual([
      "cedar-api",
      "atlas-backend",
      "north-backend",
    ]);
  });
});

describe("M1 /api/chat route (ARCH-19, ARCH-25, ARCH-71)", () => {
  beforeEach(() => { vi.spyOn(identity, "getViewer").mockResolvedValue(viewer); });

  test("rejects signed-out requests before running a tool", async () => {
    vi.mocked(identity.getViewer).mockResolvedValueOnce(null);
    const res = await POST(new Request("http://localhost/api/chat", { method: "POST" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: "unauthenticated" });
  });
  test("returns 400 problem JSON on invalid request body", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [] }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(res.headers.get("Content-Type")).toContain("application/problem+json");
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("invalid");
  });

  test("returns 503 model-unavailable when MODEL_* env vars are unset", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ id: "m1", role: "user", parts: [{ type: "text", text: "Hi" }] }],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    expect(res.headers.get("Content-Type")).toContain("application/problem+json");
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("model-unavailable");
  });
});

describe("M1 ChatPanel component", () => {
  test("renders starter prompts and accessible composer", () => {
    const html = renderToStaticMarkup(<ConversationProvider><ChatPanel /></ConversationProvider>);
    expect(html).toContain("Which roles fit me right now?");
    expect(html).toContain("Sort my openings by fit only");
    expect(html).toContain("Ask the assistant");
    expect(html).toContain("never edits your profile");
  });
});
