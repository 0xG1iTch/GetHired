// RAG over stories: only approved text leaves, vectors only choose the order, and the AI being down is not an error.
import { beforeEach, expect, test, vi } from "vitest";
import { MockEmbeddingModelV3 } from "ai/test";
import { viewer } from "@/fixtures/demo";
import { logAiFailure } from "@/lib/ai-failure";
import { createEmbedderFromEnv } from "@/lib/model";
import { importClient } from "@/services/identity/admin";
import { requireIdentitySession } from "@/services/identity/session";
import { searchStories } from "@/services/story-search";

vi.mock("@/lib/model", () => ({ createEmbedderFromEnv: vi.fn() }));
vi.mock("@/lib/ai-failure", () => ({ logAiFailure: vi.fn() }));
vi.mock("@/services/identity/admin", () => ({ importClient: vi.fn() }));
vi.mock("@/services/identity/session", async (original) => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));

const row = (id: string, advice: string) => ({ id, revision: 1, company_id: "atlas-labs", field: "backend", engagement: "internship", year: 2026, kind: "application",
  application_route: "LinkedIn", stages: [], themes: ["SQL joins"], assessment_format: null, advice, companies: { name: "Atlas Labs", is_fictional: true } });
const stories = [row("a", "First"), row("b", "Second"), row("c", "Third")];
const table = (log: [string, unknown][]) => {
  let rows = stories;
  const query = { select: () => query, order: () => query, limit: (n: number) => { rows = rows.slice(0, n); return query; },
    eq: (key: string, value: unknown) => { log.push([key, value]); return query; },
    in: (_: string, ids: string[]) => { rows = rows.filter((r) => ids.includes(r.id)); return query; },
    then: (done: (value: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(done) };
  return query;
};
const embedded: string[] = [];
const embedder = new MockEmbeddingModelV3({ maxEmbeddingsPerCall: 100, doEmbed: async ({ values }) => { embedded.push(...values); return { embeddings: values.map(() => [1, 0]), warnings: [] }; } });
const upsert = vi.fn(async () => ({ error: null }));
let reads: [string, unknown][]; let missing: string[];

beforeEach(() => {
  vi.clearAllMocks(); embedded.length = 0; reads = []; missing = ["b"];
  vi.mocked(requireIdentitySession).mockResolvedValue({ client: { from: () => table(reads) }, user: { id: viewer.userId } } as never);
  vi.mocked(createEmbedderFromEnv).mockReturnValue(embedder);
  vi.mocked(importClient).mockReturnValue({ from: () => ({ ...table([]), upsert }),
    rpc: async (name: string) => ({ error: null, data: name === "closest_stories" ? ["c", "a"] : missing }) } as never);
});

test("returns the closest stories in order, read again with the student's own session", async () => {
  const result = await searchStories(viewer, "What do they ask about joins?");
  expect(result.byMeaning).toBe(true);
  expect(result.stories.map((s) => s.id)).toEqual(["c", "a"]);
  expect(result.stories[0]).toMatchObject({ companyName: "Atlas Labs", isFictional: true });
  expect(reads).toContainEqual(["status", "approved"]);
});

test("only stories without a vector are sent, as their published text", async () => {
  await searchStories(viewer, "joins");
  expect(embedded).toEqual(["Applied at Atlas Labs: backend internship, 2026. Applied through: LinkedIn. Asked about: SQL joins. Advice: Second", "joins"]);
  missing = []; embedded.length = 0;
  await searchStories(viewer, "joins");
  expect(embedded).toEqual(["joins"]);
  expect(upsert).toHaveBeenCalledTimes(1);
});

test("no AI, or a failing one, gives the newest approved stories and says so", async () => {
  vi.mocked(createEmbedderFromEnv).mockReturnValueOnce(null);
  expect(await searchStories(viewer, "joins")).toMatchObject({ byMeaning: false, stories: [{ id: "a" }, { id: "b" }, { id: "c" }] });
  vi.mocked(createEmbedderFromEnv).mockReturnValueOnce(new MockEmbeddingModelV3({ doEmbed: async () => { throw new Error("no credit"); } }));
  expect((await searchStories(viewer, "joins")).byMeaning).toBe(false);
  expect(logAiFailure).toHaveBeenCalledWith("story-search", expect.anything());
  expect(reads.filter(([key, value]) => key === "status" && value === "approved")).toHaveLength(2);
});

test("an empty question never reaches the AI or the database", async () => {
  await expect(searchStories(viewer, " ")).rejects.toMatchObject({ code: "invalid" });
  expect(requireIdentitySession).not.toHaveBeenCalled();
});
