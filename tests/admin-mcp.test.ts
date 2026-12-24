// The admin MCP: who gets in, what a preview does, and that every change is logged and can be undone.
import { beforeEach, expect, test, vi } from "vitest";
import { viewer as student } from "@/fixtures/demo";

const viewer = { ...student, isReviewer: true };
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
const writes: [string, string, Row | null][] = [];
/** A tiny in-memory stand-in for the query builder. */
function table(name: string) {
  let keep: ((row: Row) => boolean)[] = [], mode: "read" | "update" | "delete" = "read", values: Row = {}, single = false;
  const run = () => {
    const found = (db[name] ??= []).filter((row) => keep.every((f) => f(row)));
    if (mode === "update") { found.forEach((row) => Object.assign(row, values)); writes.push(["update", name, values]); }
    if (mode === "delete") writes.push(["delete", name, null]);
    return { data: single ? found[0] ?? null : structuredClone(found), error: null, count: found.length };
  };
  const q: Record<string, unknown> = { then: (done: (v: unknown) => unknown) => Promise.resolve(run()).then(done) };
  for (const same of ["select", "limit", "order", "gte"]) q[same] = () => q;
  q.eq = (c: string, v: unknown) => { keep = [...keep, (r) => r[c] === v]; return q; };
  q.neq = (c: string, v: unknown) => { keep = [...keep, (r) => r[c] !== v]; return q; };
  q.not = () => q;
  q.maybeSingle = q.single = () => { single = true; return q; };
  q.update = (v: Row) => { mode = "update"; values = v; return q; };
  q.delete = () => { mode = "delete"; return q; };
  q.upsert = async (v: Row) => { db[name] = [...(db[name] ?? []).filter((r) => r.name !== v.name), v]; writes.push(["upsert", name, v]); return { error: null }; };
  q.insert = (v: Row) => { const row = { id: crypto.randomUUID(), at: "2026-12-24T00:00:00Z", undone_at: null, ...v }; (db[name] ??= []).push(row); writes.push(["insert", name, row]); keep = [(r) => r === row]; return q; };
  return q;
}
const { sessionOf } = vi.hoisted(() => ({ sessionOf: vi.fn() }));
vi.mock("@/services/identity/client", async (original) => ({ ...(await original<typeof import("@/services/identity/client")>()), sessionOf }));
vi.mock("@/services/identity/admin", () => ({ importClient: () => ({ from: table }) }));
vi.mock("@/app/auth/response", () => ({ appOrigin: () => "https://gethired.example" }));
vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ APP_URL: "https://gethired.example", SUPABASE_URL: "https://project.supabase.example", SUPABASE_PUBLISHABLE_KEY: "x" }) }));
import { GET as metadata } from "@/app/.well-known/oauth-protected-resource/[[...path]]/route";
import { POST } from "@/app/mcp/route";

const offer = { id: "00000000-0000-4000-8000-0000000000a1", source_id: "employer-careers", is_fictional: false, hidden: false, title: "Backend intern", company_id: "acme", field: "backend", engagement: "internship", city: "Rabat", remote: "no", required_skills: ["sql"], preferred_skills: [], tasks: [], monthly_mad: null, min_years: null, expires_on: null, posted_on: "2026-12-20", apply_url: "https://acme.example/1" };
beforeEach(() => {
  writes.length = 0; for (const name of Object.keys(db)) delete db[name];
  Object.assign(db, { reviewers: [{ user_id: viewer.userId }], jobs: [structuredClone(offer), { ...offer, id: "00000000-0000-4000-8000-0000000000a2", source_id: "my-offers", title: "Private to a student" }], companies: [{ id: "acme", name: "Acme", reviewed: true, is_fictional: false, cities: [] }, { id: "typed", name: "Typed by a student", reviewed: false, is_fictional: false }] });
  sessionOf.mockImplementation(async (token: string) => token.startsWith("good") ? { client: { from: table }, user: { id: viewer.userId } } : null);
});
const call = (body: object, token = "good-token-of-a-reviewer") => POST(new Request("https://gethired.example/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18", ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...body }) }));
async function result(response: Response) {
  const text = await response.text(), json = text.startsWith("{") ? text : text.split("\n").find((line) => line.startsWith("data: "))!.slice(6);
  return JSON.parse(json).result;
}
async function tool(name: string, args: object = {}) {
  const r = await result(await call({ method: "tools/call", params: { name, arguments: args } })), text = r.content[0].text as string;
  return r.isError ? { error: text } : JSON.parse(text).data;
}

test("without a good token nobody gets in, and the answer says where to sign in", async () => {
  for (const token of ["", "bad-token-of-somebody", "x"]) {
    const response = await call({ method: "tools/list" }, token);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe('Bearer resource_metadata="https://gethired.example/.well-known/oauth-protected-resource/mcp"');
  }
  expect(await metadata().json()).toMatchObject({ resource: "https://gethired.example/mcp", authorization_servers: ["https://project.supabase.example/auth/v1"] });
});
test("a student with a good token is refused, also when they stop being a reviewer between two calls", async () => {
  db.reviewers = [];
  expect((await call({ method: "tools/list" })).status).toBe(403);
});
test("an assistant sees every tool, with reading and writing told apart", async () => {
  const { tools } = await result(await call({ method: "tools/list" })) as { tools: { name: string; annotations: { readOnlyHint: boolean }; inputSchema: { properties?: object } }[] };
  expect(tools.map((t) => t.name).sort()).toEqual(["add_company", "add_event", "add_offer", "change", "check_offers_now", "close", "find", "get", "history", "overview", "read_text", "reopen", "review", "review_queue", "set_switch", "undo"]);
  expect(tools.filter((t) => t.annotations.readOnlyHint).map((t) => t.name).sort()).toEqual(["find", "get", "history", "overview", "read_text", "review_queue"]);
  for (const t of tools.filter((x) => /^(add_|change|close|reopen)/.test(x.name))) expect(t.inputSchema.properties, t.name).toHaveProperty("dry_run");
});
test("a student's private offer and an unconfirmed company are never found", async () => {
  expect((await tool("find", { kind: "offer" })).items).toEqual([expect.objectContaining({ name: "Backend intern", company: "Acme", state: "live" })]);
  expect(await tool("get", { kind: "offer", id: "00000000-0000-4000-8000-0000000000a2" })).toEqual({ error: expect.stringContaining("No offer has this id") });
  expect((await tool("find", { kind: "company", text: "typed" })).total).toBe(0);
  expect((await tool("find", { kind: "offer", text: "acme sql" })).total).toBe(1);
});
test("a preview saves nothing, a change is logged with what was there, and undo puts it back", async () => {
  const args = { kind: "offer", id: offer.id, changes: { city: "Tanger", required_skills: ["Docker", "PostgreSQL"], title: "Backend intern" } };
  expect(await tool("change", { ...args, dry_run: true })).toEqual({ would_change: "Backend intern", before: { city: "Rabat", required_skills: ["sql"] }, after: { city: "Tanger", required_skills: ["docker", "sql"] } });
  expect(writes).toEqual([]);
  const { change_id } = await tool("change", args);
  expect(db.jobs[0]).toMatchObject({ city: "Tanger", required_skills: ["docker", "sql"] });
  expect(db.admin_changes).toEqual([expect.objectContaining({ id: change_id, user_id: viewer.userId, action: "change", before: { city: "Rabat", required_skills: ["sql"] } })]);
  await tool("undo", { change_id });
  expect(db.jobs[0]).toMatchObject({ city: "Rabat", required_skills: ["sql"] });
  expect(await tool("undo", { change_id })).toEqual({ error: "This change was already undone." });
});
test("a field we don't have, a wrong value or one person's address changes nothing", async () => {
  for (const [kind, id, changes] of [["offer", offer.id, { hidden: true }], ["offer", offer.id, { source_id: "x" }], ["offer", offer.id, { apply: "javascript:alert(1)" }], ["offer", offer.id, { closes_on: "tomorrow" }], ["offer", offer.id, { apply: "first.last@acme.example" }], ["offer", offer.id, { apply: "https://lnkd.in/abc" }], ["company", "acme", { website: "http://acme.example" }], ["company", "acme", { apply_email: "first.last@acme.example" }], ["company", "typed", { about: "Hello there" }]])
    expect(await tool("change", { kind, id, changes }), JSON.stringify(changes)).toHaveProperty("error");
  expect(writes).toEqual([]);
});
test("closing hides an offer with its own mark, and a company closes all of its offers", async () => {
  expect(await tool("close", { kind: "company", id: "acme", dry_run: true })).toEqual({ would_close: [{ id: offer.id, name: "Backend intern" }] });
  await tool("close", { kind: "offer", id: offer.id });
  expect(db.jobs[0]).toMatchObject({ hidden: true, expires_on: null }); // the automatic check would reopen an end date
  expect((await tool("find", { kind: "offer" })).items[0].state).toBe("closed by a reviewer");
  await tool("reopen", { kind: "offer", id: offer.id });
  expect(db.jobs[0].hidden).toBe(false);
  expect((await tool("history")).map((c: Row) => c.action).sort()).toEqual(["close", "reopen"]);
});
test("switches take only on or off, and a notice can be undone", async () => {
  expect(await tool("set_switch", { setting: "ai", value: "maybe" })).toHaveProperty("error");
  const { change_id } = await tool("set_switch", { setting: "notice", value: "Maintenance at 18:00" });
  expect(db.settings).toEqual([expect.objectContaining({ name: "notice", value: "Maintenance at 18:00" })]);
  await tool("undo", { change_id });
  expect(db.settings).toEqual([expect.objectContaining({ name: "notice", value: "" })]);
});
test("a pasted post is read with our own rules, and says what is missing", async () => {
  expect(await tool("read_text", { text: "ACME recrute un Développeur Python à Rabat. CDI. Docker. Envoyez votre CV en message privé." })).toMatchObject({ what: "offer", facts: { title: "Développeur Python", company: "ACME", city: "Rabat", engagement: "job" }, missing: [expect.stringContaining("link of their post")] });
});
