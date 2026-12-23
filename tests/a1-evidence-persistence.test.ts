// ARCH-20/44: actual PostgREST client against a durable fake transport with NO RLS.
// This deliberately makes the service's own ownership filters necessary. Live RLS is A8.
import { randomUUID } from "node:crypto";
import { AuthSessionMissingError, createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getSessionClient } from "@/services/identity/client";
import { identity } from "@/services/identity";
import { addManualEvidence, evidence } from "@/services/evidence";
import { getServerEnv } from "@/lib/env";
import type { Viewer } from "@/lib/contracts";

vi.mock("@/services/identity/client", () => ({ getSessionClient: vi.fn() }));
vi.mock("@/lib/env", () => ({ getServerEnv: vi.fn() }));
const alice: Viewer = { userId: "11111111-1111-4111-8111-111111111111", has42: false, isReviewer: false };
const bob: Viewer = { ...alice, userId: "22222222-2222-4222-8222-222222222222" };
const projectA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const projectB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
type Row = Record<string, unknown>;
let tables: Record<string, Row[]>;
let current: Viewer | null;
let failure: boolean;
let writes: number;

async function transport(input: RequestInfo | URL, init?: RequestInit) {
  if (failure) return Response.json({ code: "offline", message: "private backend detail" }, { status: 400 });
  const url = new URL(String(input));
  const table = url.pathname.split("/").at(-1)!;
  const rows = tables[table] ?? [];
  const matches = (row: Row) => [...url.searchParams].every(([key, value]) =>
    !value.startsWith("eq.") || String(row[key]) === value.slice(3));
  let result = rows.filter(matches);
  const method = init?.method ?? "GET";
  if (method === "POST") {
    writes++;
    const row = JSON.parse(String(init?.body));
    if (rows.some((old) => old.project_id === row.project_id && old.skill === row.skill && old.source_ref === row.source_ref)) {
      return Response.json({ code: "23505", message: "duplicate" }, { status: 409 });
    }
    result = [{ ...row, id: randomUUID() }];
    rows.push(...result);
  } else if (method === "PATCH") {
    writes++;
    const changes = JSON.parse(String(init?.body));
    result.forEach((row) => Object.assign(row, changes));
  }
  const fields = url.searchParams.get("select")?.split(",");
  result = result.map((row) => fields ? Object.fromEntries(fields.map((key) => [key, row[key]])) : row);
  const single = new Headers(init?.headers).get("accept")?.includes("application/vnd.pgrst.object+json");
  return Response.json(single ? result[0] ?? null : result);
}

beforeEach(() => {
  current = alice; failure = false; writes = 0;
  tables = {
    projects: [
      { id: projectA, user_id: alice.userId, source: "manual", name: "Alice project", url: null },
      { id: projectB, user_id: bob.userId, source: "manual", name: "Bob project", url: null },
    ], evidence: [], reviewers: [{ user_id: bob.userId }], provider_identities: [],
  };
  vi.mocked(getServerEnv).mockReturnValue({ SUPABASE_URL: "https://example.test", SUPABASE_PUBLISHABLE_KEY: "test" });
  vi.mocked(getSessionClient).mockImplementation(async () => {
    // A new client on every service call: no process-local evidence state.
    const client = createClient("https://example.test", "test", {
      global: { fetch: transport }, auth: { persistSession: false, autoRefreshToken: false },
    });
    vi.spyOn(client.auth, "getUser").mockResolvedValue(current ? {
      data: { user: { id: current.userId, app_metadata: {}, user_metadata: { isReviewer: true },
        aud: "authenticated", created_at: "2026-01-01", identities: [] } }, error: null,
    } : { data: { user: null }, error: new AuthSessionMissingError() });
    return client;
  });
});

const input = () => ({ projectId: projectA, skill: "http", claim: "I implemented the HTTP parser" });

describe("A1/M3 persistent evidence and ownership", () => {
  test("manual entry survives fresh clients, rejection survives reload, and accounts see only their rows", async () => {
    const added = await addManualEvidence(alice, input());
    expect(added).toMatchObject({ status: "confirmed", sourceRef: "student-reported" });
    expect(await evidence.listEvidence(alice)).toEqual([added]);
    await evidence.setEvidenceStatus(alice, added.id, "rejected");
    expect(await evidence.listEvidence(alice)).toEqual([{ ...added, status: "rejected" }]);
    current = bob;
    expect(await evidence.listEvidence(bob)).toEqual([]);
    expect(await identity.listProjects(bob)).toEqual([{ id: projectB, source: "manual", name: "Bob project", url: null }]);
  });

  test("another account cannot read with a forged Viewer, change an evidence ID, or attach to a foreign project", async () => {
    const added = await addManualEvidence(alice, input());
    current = bob;
    for (const attempt of [
      () => evidence.listEvidence(alice),
      () => identity.listProjects(alice),
      () => identity.listConnections(alice),
      () => evidence.setEvidenceStatus(alice, added.id, "rejected"),
      () => addManualEvidence(alice, input()),
    ]) await expect(attempt()).rejects.toMatchObject({ code: "forbidden" });
    await expect(evidence.setEvidenceStatus(bob, added.id, "rejected")).rejects.toMatchObject({ code: "not-found" });
    await expect(addManualEvidence(bob, input())).rejects.toMatchObject({ code: "not-found" });
    await expect(evidence.proposeEvidence(bob, projectA)).rejects.toMatchObject({ code: "not-found" });
    expect(tables.evidence[0].status).toBe("confirmed");
  });

  test("signed-out services fail closed", async () => {
    current = null;
    expect(await identity.getViewer()).toBeNull();
    await expect(evidence.listEvidence(alice)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(addManualEvidence(alice, input())).rejects.toMatchObject({ code: "unauthenticated" });
  });

  test("getViewer derives privileges from owner-filtered database rows, never user metadata", async () => {
    expect(await identity.getViewer()).toEqual(alice);
    tables.provider_identities.push({ id: randomUUID(), user_id: alice.userId, provider: "42", status: "connected" });
    expect(await identity.getViewer()).toEqual({ ...alice, has42: true });
    current = bob;
    expect(await identity.getViewer()).toEqual({ ...bob, isReviewer: true });
  });

  test("missing configuration does not silently authenticate a demo account", async () => {
    vi.mocked(getServerEnv).mockReturnValue({});
    expect(await identity.getViewer()).toBeNull();
  });

  test("rejects whitespace, unknown skills, invalid IDs and runtime status values without writes", async () => {
    for (const override of [{ claim: "   " }, { skill: "invented-skill" }, { projectId: "demo-project" }]) {
      await expect(addManualEvidence(alice, { ...input(), ...override })).rejects.toMatchObject({ code: "invalid" });
    }
    await expect(evidence.setEvidenceStatus(alice, randomUUID(), "proposed" as "confirmed"))
      .rejects.toMatchObject({ code: "invalid" });
    expect(writes).toBe(0);
  });

  test("duplicate source does not overwrite a rejected claim", async () => {
    const added = await addManualEvidence(alice, input());
    await evidence.setEvidenceStatus(alice, added.id, "rejected");
    await expect(addManualEvidence(alice, input())).rejects.toMatchObject({ code: "invalid" });
    expect(tables.evidence).toHaveLength(1);
    expect(tables.evidence[0].status).toBe("rejected");
  });

  test("database failures expose no backend detail and never return fixtures", async () => {
    failure = true;
    await expect(evidence.listEvidence(alice)).rejects.toMatchObject({
      code: "provider-unavailable", message: "Could not save or load your data. Try again.",
    });
  });
});
